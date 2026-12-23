import type {
  DailyPoint,
  ExplainRequest,
  HourlyPoint,
  OpenMeteoForecastRaw,
  ProcessedForecast,
  RainCategory,
  WeatherFactorItem,
} from "./schemas";

const DAY_SHORT_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAY_FULL_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

/**
 * Menentukan kategori hujan berdasarkan akumulasi curah hujan harian/periode
 * (`precipitation_sum` dalam mm) dan peluang hujan (`probability` dalam %).
 *
 * Aturan klasifikasi RainCast AI (mengacu ambang intensitas curah hujan harian
 * yang umum dipakai untuk prakiraan publik di Indonesia + gating probabilitas):
 *
 * 1. "Hujan Lebat":
 *    - precipitationSum >= 20 mm DAN probability >= 50%, ATAU
 *    - precipitationSum >= 35 mm (intensitas sangat tinggi meski probabilitas >= 35%).
 * 2. "Hujan Sedang":
 *    - precipitationSum >= 5 mm DAN probability >= 40%, ATAU
 *    - precipitationSum >= 2.5 mm DAN probability >= 70%.
 * 3. "Gerimis":
 *    - precipitationSum >= 0.5 mm DAN probability >= 25%, ATAU
 *    - precipitationSum > 0 mm DAN probability >= 45%.
 * 4. "Berawan":
 *    - Curah hujan < 0.5 mm, namun probability >= 20% ATAU tutupan awan >= 55%.
 * 5. "Cerah":
 *    - Curah hujan < 0.5 mm, probability < 20%, dan tutupan awan < 55%.
 */
export function classifyRainCategory(params: {
  precipitationSum: number;
  probability: number;
  cloudCover?: number;
}): RainCategory {
  const mm = Math.max(0, params.precipitationSum);
  const prob = Math.max(0, Math.min(100, params.probability));
  const cloud = Math.max(0, Math.min(100, params.cloudCover ?? 40));

  if ((mm >= 20 && prob >= 50) || (mm >= 35 && prob >= 35)) {
    return "Hujan Lebat";
  }
  if ((mm >= 5 && prob >= 40) || (mm >= 2.5 && prob >= 70)) {
    return "Hujan Sedang";
  }
  if ((mm >= 0.5 && prob >= 25) || (mm > 0 && prob >= 45)) {
    return "Gerimis";
  }
  if (prob >= 20 || cloud >= 55) {
    return "Berawan";
  }
  return "Cerah";
}

/**
 * Mengembalikan saran singkat & rentang perkiraan mm yang mudah dibaca pengguna.
 */
export function getCategoryQuickHint(
  category: RainCategory,
  precipitationMm: number
): { advice: string; mmRangeText: string } {
  const rounded = Math.round(precipitationMm * 10) / 10;
  let mmRangeText = `${rounded.toFixed(1).replace(".", ",")} mm`;

  if (precipitationMm >= 2) {
    const low = Math.max(1, Math.floor(precipitationMm * 0.8));
    const high = Math.ceil(precipitationMm * 1.25);
    mmRangeText = `${low}–${high} mm`;
  } else if (precipitationMm > 0 && precipitationMm < 0.5) {
    mmRangeText = "< 0,5 mm";
  } else if (precipitationMm === 0) {
    mmRangeText = "0 mm";
  }

  switch (category) {
    case "Hujan Lebat":
      return {
        advice: "Siapkan payung/jas hujan dan waspadai genangan.",
        mmRangeText,
      };
    case "Hujan Sedang":
      return {
        advice: "Bawa payung dan pertimbangkan tunda jemuran luar.",
        mmRangeText,
      };
    case "Gerimis":
      return {
        advice: "Sedia payung lipat untuk aktivitas luar ruangan.",
        mmRangeText,
      };
    case "Berawan":
      return {
        advice: "Cuaca cenderung teduh, aktivitas luar relatif aman.",
        mmRangeText,
      };
    case "Cerah":
      return {
        advice: "Cerah bersahabat, waktu ideal untuk beraktivitas di luar.",
        mmRangeText,
      };
  }
}

/**
 * Menentukan waktu dalam sehari (Bahasa Indonesia) dari timestamp ISO lokal Open-Meteo.
 */
function getIndonesianTimeSegment(hour: number): string {
  if (hour >= 5 && hour < 11) return "pagi";
  if (hour >= 11 && hour < 15) return "siang";
  if (hour >= 15 && hour < 18) return "sore";
  return "malam";
}

function safeNum(val: number | null | undefined, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

/**
 * Mengubah respons mentah Open-Meteo menjadi struktur terproses untuk UI & ringkasan AI.
 */
export function processOpenMeteoForecast(
  raw: OpenMeteoForecastRaw,
  locationMeta: { name: string; region: string },
  cached: boolean
): ProcessedForecast {
  const allHourly: HourlyPoint[] = raw.hourly.time.map((isoTime, idx) => {
    const hourStr = isoTime.slice(11, 16); // "HH:MM"
    return {
      time: isoTime,
      hourLabel: hourStr || "00:00",
      temperature: Math.round(safeNum(raw.hourly.temperature_2m[idx], 26) * 10) / 10,
      humidity: Math.round(safeNum(raw.hourly.relative_humidity_2m[idx], 75)),
      precipitationProbability: Math.round(
        safeNum(raw.hourly.precipitation_probability[idx], 0)
      ),
      precipitationMm:
        Math.round(safeNum(raw.hourly.precipitation[idx], 0) * 10) / 10,
      cloudCover: Math.round(safeNum(raw.hourly.cloud_cover[idx], 50)),
      surfacePressure: Math.round(safeNum(raw.hourly.surface_pressure[idx], 1010)),
      windSpeed: Math.round(safeNum(raw.hourly.wind_speed_10m[idx], 8) * 10) / 10,
    };
  });

  // Ambil 24 jam ke depan mulai dari jam lokal saat ini di timezone lokasi
  const nowStartIndex = findCurrentHourIndex(raw.hourly.time, raw.utc_offset_seconds);
  const hourly24h = allHourly.slice(nowStartIndex, nowStartIndex + 24);

  const daily7d: DailyPoint[] = raw.daily.time.slice(0, 7).map((dateStr, idx) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const utcDate = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
    const dayIdx = utcDate.getUTCDay();

    const precipSum =
      Math.round(safeNum(raw.daily.precipitation_sum[idx], 0) * 10) / 10;
    const probMax = Math.round(
      safeNum(raw.daily.precipitation_probability_max[idx], 0)
    );

    const dayHours = allHourly.filter((h) => h.time.startsWith(dateStr));
    const avgCloud =
      dayHours.length > 0
        ? dayHours.reduce((sum, h) => sum + h.cloudCover, 0) / dayHours.length
        : 50;

    return {
      date: dateStr,
      dayShort: idx === 0 ? "Hari Ini" : DAY_SHORT_ID[dayIdx] ?? dateStr.slice(5),
      dayFull: idx === 0 ? "Hari Ini" : idx === 1 ? "Besok" : DAY_FULL_ID[dayIdx] ?? dateStr,
      precipitationSum: precipSum,
      precipitationProbabilityMax: probMax,
      tempMin: Math.round(safeNum(raw.daily.temperature_2m_min[idx], 23)),
      tempMax: Math.round(safeNum(raw.daily.temperature_2m_max[idx], 31)),
      category: classifyRainCategory({
        precipitationSum: precipSum,
        probability: probMax,
        cloudCover: avgCloud,
      }),
    };
  });

  return {
    location: {
      name: locationMeta.name,
      region: locationMeta.region,
      latitude: raw.latitude,
      longitude: raw.longitude,
      timezone: raw.timezone,
    },
    fetchedAt: new Date().toISOString(),
    cached,
    hourly24h: hourly24h.length > 0 ? hourly24h : allHourly.slice(0, 24),
    daily7d,
    allHourly,
  };
}

function findCurrentHourIndex(times: string[], utcOffsetSeconds: number): number {
  if (times.length === 0) return 0;
  const localNow = new Date(Date.now() + utcOffsetSeconds * 1000);
  const yyyy = localNow.getUTCFullYear();
  const mm = String(localNow.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(localNow.getUTCDate()).padStart(2, "0");
  const hh = String(localNow.getUTCHours()).padStart(2, "0");
  const targetPrefix = `${yyyy}-${mm}-${dd}T${hh}`;

  const exactIdx = times.findIndex((t) => t.startsWith(targetPrefix));
  if (exactIdx >= 0) return exactIdx;

  const afterIdx = times.findIndex((t) => t >= targetPrefix);
  return afterIdx >= 0 ? afterIdx : 0;
}

/**
 * Menghitung ringkasan cuaca & faktor utama untuk hari tertentu (default index 1 = Besok,
 * atau index 0 = Hari Ini jika dipilih pengguna).
 */
export function buildDaySummary(
  forecast: ProcessedForecast,
  dayIndex: number
): {
  day: DailyPoint;
  avgTempC: number;
  avgHumidityPct: number;
  avgCloudCoverPct: number;
  avgPressureHpa: number;
  avgWindSpeedKmh: number;
  riskyWindow: string;
  riskyWindowProbabilityPct: number;
  factors: WeatherFactorItem[];
  explainPayload: ExplainRequest;
} {
  const safeDayIndex = Math.min(Math.max(0, dayIndex), Math.max(0, forecast.daily7d.length - 1));
  const day = forecast.daily7d[safeDayIndex];

  const dayHours = forecast.allHourly.filter((h) => h.time.startsWith(day.date));
  const hours = dayHours.length > 0 ? dayHours : forecast.hourly24h;

  const avg = (getter: (h: HourlyPoint) => number) =>
    hours.length > 0
      ? hours.reduce((acc, h) => acc + getter(h), 0) / hours.length
      : 0;

  const avgTempC = Math.round(avg((h) => h.temperature));
  const avgHumidityPct = Math.round(avg((h) => h.humidity));
  const avgCloudCoverPct = Math.round(avg((h) => h.cloudCover));
  const avgPressureHpa = Math.round(avg((h) => h.surfacePressure));
  const avgWindSpeedKmh = Math.round(avg((h) => h.windSpeed) * 10) / 10;

  // Cari jam dengan risiko hujan tertinggi pada hari tersebut
  let peakHour = hours[0];
  for (const h of hours) {
    const scoreH = h.precipitationProbability * 1.2 + h.precipitationMm * 15;
    const scorePeak =
      (peakHour?.precipitationProbability ?? 0) * 1.2 +
      (peakHour?.precipitationMm ?? 0) * 15;
    if (scoreH > scorePeak) {
      peakHour = h;
    }
  }

  const peakHourNum = peakHour ? Number(peakHour.hourLabel.slice(0, 2)) : 15;
  const endHourNum = (peakHourNum + 3) % 24;
  const segment = getIndonesianTimeSegment(peakHourNum);
  const startStr = `${String(peakHourNum).padStart(2, "0")}.00`;
  const endStr = `${String(endHourNum).padStart(2, "0")}.00`;
  const riskyWindow = `${day.dayFull} ${segment} (${startStr}–${endStr})`;
  const riskyWindowProbabilityPct = peakHour?.precipitationProbability ?? day.precipitationProbabilityMax;

  // Skor kontribusi faktor utama (untuk visualisasi informatif & jujur secara meteorologis)
  const humidityScore = Math.max(5, Math.min(100, (avgHumidityPct - 45) * 1.8));
  const cloudScore = Math.max(5, Math.min(100, avgCloudCoverPct * 0.95));
  const pressureDropScore = Math.max(
    5,
    Math.min(100, (1016 - avgPressureHpa) * 5 + 20)
  );
  const totalScore = humidityScore + cloudScore + pressureDropScore || 1;

  const humidityContrib = Math.round((humidityScore / totalScore) * 100);
  const cloudContrib = Math.round((cloudScore / totalScore) * 100);
  const pressureContrib = Math.max(1, 100 - humidityContrib - cloudContrib);

  const factors: WeatherFactorItem[] = [
    {
      key: "humidity",
      label: "Kelembapan udara",
      statusLabel:
        avgHumidityPct >= 80
          ? "Kelembapan tinggi"
          : avgHumidityPct >= 65
          ? "Kelembapan sedang"
          : "Udara cukup kering",
      valueDisplay: `${avgHumidityPct}%`,
      contributionPct: humidityContrib,
      barPct: avgHumidityPct,
    },
    {
      key: "cloudCover",
      label: "Tutupan awan",
      statusLabel:
        avgCloudCoverPct >= 75
          ? "Tutupan awan tebal"
          : avgCloudCoverPct >= 45
          ? "Berawan sebagian"
          : "Awan tipis / cerah",
      valueDisplay: `${avgCloudCoverPct}%`,
      contributionPct: cloudContrib,
      barPct: avgCloudCoverPct,
    },
    {
      key: "pressure",
      label: "Tekanan udara",
      statusLabel:
        avgPressureHpa <= 1008
          ? "Tekanan rendah"
          : avgPressureHpa <= 1013
          ? "Tekanan normal"
          : "Tekanan tinggi",
      valueDisplay: `${avgPressureHpa} hPa`,
      contributionPct: pressureContrib,
      barPct: Math.max(
        10,
        Math.min(100, Math.round(((avgPressureHpa - 990) / 40) * 100))
      ),
    },
  ];

  const locationDisplay = forecast.location.region
    ? `${forecast.location.name}, ${forecast.location.region}`
    : forecast.location.name;

  const explainPayload: ExplainRequest = {
    locationName: locationDisplay,
    dayLabel: day.dayFull,
    category: day.category,
    probabilityPct: day.precipitationProbabilityMax,
    precipitationMm: day.precipitationSum,
    tempMinC: day.tempMin,
    tempMaxC: day.tempMax,
    humidityPct: avgHumidityPct,
    cloudCoverPct: avgCloudCoverPct,
    pressureHpa: avgPressureHpa,
    windSpeedKmh: avgWindSpeedKmh,
    riskyWindow,
    riskyWindowProbabilityPct,
  };

  return {
    day,
    avgTempC,
    avgHumidityPct,
    avgCloudCoverPct,
    avgPressureHpa,
    avgWindSpeedKmh,
    riskyWindow,
    riskyWindowProbabilityPct,
    factors,
    explainPayload,
  };
}
