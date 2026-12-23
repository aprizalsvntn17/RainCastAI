"use client";

import type { WeatherFactorItem } from "@/lib/schemas";

interface WeatherFactorsSlidersProps {
  avgTempC: number;
  avgHumidityPct: number;
  avgPressureHpa: number;
  avgCloudCoverPct: number;
  avgWindSpeedKmh: number;
}

/**
 * Menampilkan parameter cuaca utama bergaya bar-indikator seperti kolom kiri desain referensi.
 */
export function WeatherFactorsSliders({
  avgTempC,
  avgHumidityPct,
  avgPressureHpa,
  avgCloudCoverPct,
  avgWindSpeedKmh,
}: WeatherFactorsSlidersProps) {
  const rows = [
    {
      label: "Suhu rata-rata",
      value: `${avgTempC} °C`,
      pct: Math.max(8, Math.min(100, Math.round(((avgTempC - 15) / 25) * 100))),
    },
    {
      label: "Kelembapan",
      value: `${avgHumidityPct} %`,
      pct: Math.max(5, Math.min(100, avgHumidityPct)),
    },
    {
      label: "Tekanan udara",
      value: `${avgPressureHpa} hPa`,
      pct: Math.max(
        10,
        Math.min(100, Math.round(((avgPressureHpa - 990) / 40) * 100))
      ),
    },
    {
      label: "Tutupan awan",
      value: `${avgCloudCoverPct} %`,
      pct: Math.max(4, Math.min(100, avgCloudCoverPct)),
    },
    {
      label: "Kecepatan angin",
      value: `${avgWindSpeedKmh} km/j`,
      pct: Math.max(8, Math.min(100, Math.round((avgWindSpeedKmh / 45) * 100))),
    },
  ];

  return (
    <div className="space-y-4 pt-1">
      {rows.map((row) => (
        <div key={row.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-200 font-medium">{row.label}:</span>
            <span className="text-white font-semibold tabular-nums">
              {row.value}
            </span>
          </div>
          <div className="relative h-2 w-full rounded-full bg-slate-200/85 overflow-visible">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-[#2DD4FF] transition-all duration-500"
              style={{ width: `${row.pct}%` }}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-[#2DD4FF] ring-2 ring-[#0F213E] shadow transition-all duration-500"
              style={{ left: `${row.pct}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

interface FactorSummaryCardProps {
  factors: WeatherFactorItem[];
  avgTempC: number;
  avgHumidityPct: number;
  avgCloudCoverPct: number;
  avgPressureHpa: number;
}

/**
 * Menampilkan 3 kartu mini di mobile (Suhu, Lembap, Awan) + panel "Faktor utama" seperti desain referensi.
 */
export function FactorSummaryCard({
  factors,
  avgTempC,
  avgHumidityPct,
  avgCloudCoverPct,
  avgPressureHpa,
}: FactorSummaryCardProps) {
  return (
    <div className="space-y-4">
      {/* 3 kotak metrik ringkas di mobile persis desain referensi */}
      <div className="grid grid-cols-3 gap-2.5 sm:hidden">
        <div className="rounded-xl bg-[#0F213E]/95 border border-slate-700/40 p-3">
          <p className="text-[11px] text-slate-300">Suhu</p>
          <p className="text-lg font-extrabold text-white mt-0.5">{avgTempC}°C</p>
        </div>
        <div className="rounded-xl bg-[#0F213E]/95 border border-slate-700/40 p-3">
          <p className="text-[11px] text-slate-300">Lembap</p>
          <p className="text-lg font-extrabold text-white mt-0.5">
            {avgHumidityPct}%
          </p>
        </div>
        <div className="rounded-xl bg-[#0F213E]/95 border border-slate-700/40 p-3">
          <p className="text-[11px] text-slate-300">Awan</p>
          <p className="text-lg font-extrabold text-white mt-0.5">
            {avgCloudCoverPct}%
          </p>
        </div>
      </div>

      {/* Kartu Faktor Utama */}
      <section
        aria-label="Faktor utama cuaca"
        className="rounded-2xl bg-[#0F213E]/95 border border-slate-700/40 p-5 sm:p-6 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-white">
            Faktor utama
          </h3>
          <span className="text-xs text-slate-400">
            Tekanan: {avgPressureHpa} hPa
          </span>
        </div>

        <ul className="space-y-2 text-sm">
          {factors.map((factor) => (
            <li
              key={factor.key}
              className="flex items-center justify-between gap-2 text-slate-200"
            >
              <span>
                {factor.statusLabel}{" "}
                <span className="text-slate-400">({factor.valueDisplay})</span>
              </span>
              <span className="font-semibold text-[#2DD4FF] tabular-nums">
                {factor.contributionPct}%
              </span>
            </li>
          ))}
        </ul>

        <p className="text-xs text-slate-400 pt-1">
          Sumber data: Open-Meteo • Kontribusi relatif kelembapan, tutupan awan &amp; tekanan udara.
        </p>
      </section>
    </div>
  );
}
