"use client";

import {
  Cloud,
  CloudDrizzle,
  CloudRain,
  CloudRainWind,
  Sun,
} from "lucide-react";
import { getCategoryQuickHint } from "@/lib/rain-rules";
import type { DailyPoint, RainCategory } from "@/lib/schemas";

interface ResultCardProps {
  day: DailyPoint;
  riskyWindow: string;
  locationName: string;
}

function CategoryIcon({ category }: { category: RainCategory }) {
  const iconProps = {
    className: "h-12 w-12 sm:h-14 sm:w-14 text-[#2DD4FF]",
    strokeWidth: 1.9,
  };

  switch (category) {
    case "Cerah":
      return <Sun {...iconProps} />;
    case "Berawan":
      return <Cloud {...iconProps} />;
    case "Gerimis":
      return <CloudDrizzle {...iconProps} />;
    case "Hujan Sedang":
      return <CloudRain {...iconProps} />;
    case "Hujan Lebat":
      return <CloudRainWind {...iconProps} />;
  }
}

export function ResultCard({
  day,
  riskyWindow,
  locationName,
}: ResultCardProps) {
  const { advice, mmRangeText } = getCategoryQuickHint(
    day.category,
    day.precipitationSum
  );

  return (
    <section
      aria-label="Hasil prediksi curah hujan"
      className="rounded-2xl bg-[#0F213E]/95 border border-slate-700/40 p-5 sm:p-6 shadow-xl"
    >
      {/* Tampilan Mobile: simetris tengah sesuai referensi */}
      <div className="flex flex-col items-center text-center sm:hidden space-y-2.5">
        <CategoryIcon category={day.category} />
        <p className="text-xs font-medium text-slate-300">
          Prediksi {day.dayFull} • {locationName}
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight text-white">
          {day.category}
        </h2>
        <div className="text-5xl font-extrabold tracking-tight text-[#2DD4FF] leading-none py-1">
          {day.precipitationProbabilityMax}%
        </div>
        <p className="text-xs text-slate-300">
          peluang hujan • Perkiraan <span className="font-semibold text-white">{mmRangeText}</span>
        </p>
        <p className="text-xs text-slate-200 pt-1">{advice}</p>
      </div>

      {/* Tampilan Desktop/Tablet: sejajar kiri-kanan sesuai referensi */}
      <div className="hidden sm:flex items-center justify-between gap-6">
        <div className="flex items-center gap-5 min-w-0">
          <div className="shrink-0 flex items-center justify-center rounded-2xl bg-[#081529]/80 border border-cyan-500/20 p-3.5">
            <CategoryIcon category={day.category} />
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-xs sm:text-sm font-medium text-slate-300 truncate">
              Prediksi {riskyWindow}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {day.category}
            </h2>
            <p className="text-sm text-slate-200">
              {advice}{" "}
              <span className="text-slate-300">
                Perkiraan <strong className="text-white">{mmRangeText}</strong>.
              </span>
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right pl-2">
          <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#2DD4FF] leading-none">
            {day.precipitationProbabilityMax}%
          </div>
          <p className="text-xs font-medium text-slate-300 mt-1.5">
            peluang hujan
          </p>
        </div>
      </div>
    </section>
  );
}
