"use client";

import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyPoint, HourlyPoint } from "@/lib/schemas";

interface ForecastChartProps {
  daily7d: DailyPoint[];
  hourly24h: HourlyPoint[];
  selectedDayIndex: number;
  onSelectDay: (index: number) => void;
}

interface DailyTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyPoint }>;
}

function DailyTooltip({ active, payload }: DailyTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  return (
    <div className="rounded-xl bg-[#071324]/95 border border-cyan-500/35 px-3.5 py-2.5 text-xs shadow-2xl space-y-1">
      <p className="font-bold text-white">
        {d.dayFull} ({d.date})
      </p>
      <p className="text-[#2DD4FF] font-semibold">
        Peluang hujan: {d.precipitationProbabilityMax}%
      </p>
      <p className="text-slate-200">
        Curah hujan: {d.precipitationSum.toFixed(1).replace(".", ",")} mm (
        {d.category})
      </p>
      <p className="text-slate-400">
        Suhu: {d.tempMin}°C – {d.tempMax}°C
      </p>
    </div>
  );
}

interface HourlyTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: HourlyPoint }>;
}

function HourlyTooltip({ active, payload }: HourlyTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const h = payload[0].payload;

  return (
    <div className="rounded-xl bg-[#071324]/95 border border-cyan-500/35 px-3.5 py-2.5 text-xs shadow-2xl space-y-1">
      <p className="font-bold text-white">Pukul {h.hourLabel}</p>
      <p className="text-[#2DD4FF] font-semibold">
        Peluang hujan: {h.precipitationProbability}%
      </p>
      <p className="text-slate-200">
        Intensitas: {h.precipitationMm.toFixed(1).replace(".", ",")} mm/jam
      </p>
      <p className="text-slate-300">
        Suhu {h.temperature}°C • Lembap {h.humidity}% • Awan {h.cloudCover}%
      </p>
    </div>
  );
}

export function ForecastChart({
  daily7d,
  hourly24h,
  selectedDayIndex,
  onSelectDay,
}: ForecastChartProps) {
  return (
    <div className="space-y-5">
      {/* Grafik 1: Tren 7 hari (peluang hujan) */}
      <section
        aria-label="Grafik tren 7 hari"
        className="rounded-2xl bg-[#0F213E]/95 border border-slate-700/40 p-5 sm:p-6 shadow-xl space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-white">
            Tren 7 hari (peluang hujan)
          </h3>
          <span className="text-[11px] sm:text-xs text-slate-400">
            Klik batang hari untuk lihat detail
          </span>
        </div>

        <div className="h-48 sm:h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={daily7d}
              margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148, 163, 184, 0.12)"
              />
              <XAxis
                dataKey="dayShort"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#cbd5e1", fontSize: 12 }}
              />
              <YAxis
                domain={[0, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                cursor={{ fill: "rgba(45, 212, 255, 0.08)" }}
                content={<DailyTooltip />}
              />
              <Bar
                dataKey="precipitationProbabilityMax"
                radius={[8, 8, 4, 4]}
                maxBarSize={48}
                onClick={(_data, idx) => {
                  if (typeof idx === "number") onSelectDay(idx);
                }}
                className="cursor-pointer"
              >
                {daily7d.map((entry, idx) => {
                  const isSelected = idx === selectedDayIndex;
                  const isHighRisk = entry.precipitationProbabilityMax >= 55;
                  const fill = isSelected
                    ? "#2DD4FF"
                    : isHighRisk
                    ? "#22b8dc"
                    : "#2c466e";
                  return (
                    <Cell
                      key={entry.date}
                      fill={fill}
                      stroke={isSelected ? "#a5f3fc" : "transparent"}
                      strokeWidth={isSelected ? 1.5 : 0}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Grafik 2: Prakiraan per jam 24 jam ke depan */}
      <section
        aria-label="Grafik per jam 24 jam ke depan"
        className="rounded-2xl bg-[#0F213E]/95 border border-slate-700/40 p-5 sm:p-6 shadow-xl space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-white">
            Prakiraan per jam (24 jam ke depan)
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2DD4FF]" />
              Peluang (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue-500/80" />
              Curah hujan (mm)
            </span>
          </div>
        </div>

        <div className="h-48 sm:h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={hourly24h}
              margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
            >
              <defs>
                <linearGradient id="rainProbGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2DD4FF" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#2DD4FF" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148, 163, 184, 0.12)"
              />
              <XAxis
                dataKey="hourLabel"
                axisLine={false}
                tickLine={false}
                interval={3}
                tick={{ fill: "#cbd5e1", fontSize: 11 }}
              />
              <YAxis
                yAxisId="prob"
                domain={[0, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                tickFormatter={(v) => `${v}%`}
              />
              <YAxis
                yAxisId="mm"
                orientation="right"
                hide
                domain={[0, "dataMax + 2"]}
              />
              <Tooltip content={<HourlyTooltip />} />
              <Bar
                yAxisId="mm"
                dataKey="precipitationMm"
                fill="#3b82f6"
                fillOpacity={0.65}
                radius={[4, 4, 0, 0]}
                maxBarSize={14}
              />
              <Area
                yAxisId="prob"
                type="monotone"
                dataKey="precipitationProbability"
                stroke="#2DD4FF"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#rainProbGradient)"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
