import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { weatherCache } from "@/lib/cache";
import { processOpenMeteoForecast } from "@/lib/rain-rules";
import {
  OpenMeteoForecastResponseSchema,
  type OpenMeteoForecastRaw,
} from "@/lib/schemas";

const ForecastQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  name: z.string().trim().min(1).max(100).optional().default("Lokasi Pilihan"),
  region: z.string().trim().max(100).optional().default(""),
});

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const parsed = ForecastQuerySchema.safeParse({
    lat: searchParams.get("lat"),
    lon: searchParams.get("lon"),
    name: searchParams.get("name") || undefined,
    region: searchParams.get("region") || "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Koordinat lokasi tidak valid." },
      { status: 400 }
    );
  }

  const { lat, lon, name, region } = parsed.data;
  const cacheKey = `forecast:${lat.toFixed(3)},${lon.toFixed(3)}`;
  const cachedRaw = weatherCache.get<OpenMeteoForecastRaw>(cacheKey);

  if (cachedRaw) {
    const processed = processOpenMeteoForecast(
      cachedRaw,
      { name, region },
      true
    );
    return NextResponse.json(processed);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("forecast_days", "7");
    url.searchParams.set(
      "hourly",
      [
        "temperature_2m",
        "relative_humidity_2m",
        "precipitation_probability",
        "precipitation",
        "cloud_cover",
        "surface_pressure",
        "wind_speed_10m",
      ].join(",")
    );
    url.searchParams.set(
      "daily",
      [
        "precipitation_sum",
        "precipitation_probability_max",
        "temperature_2m_max",
        "temperature_2m_min",
      ].join(",")
    );

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Open-Meteo gagal memberikan data prakiraan cuaca." },
        { status: 502 }
      );
    }

    const json: unknown = await res.json();
    const validated = OpenMeteoForecastResponseSchema.safeParse(json);

    if (!validated.success) {
      return NextResponse.json(
        { error: "Struktur respons prakiraan Open-Meteo tidak sesuai." },
        { status: 502 }
      );
    }

    weatherCache.set(cacheKey, validated.data);

    const processed = processOpenMeteoForecast(
      validated.data,
      { name, region },
      false
    );
    return NextResponse.json(processed);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isAbort
          ? "Permintaan data cuaca melebihi batas waktu."
          : "Tidak dapat terhubung ke layanan cuaca Open-Meteo.",
      },
      { status: 504 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
