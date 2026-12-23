"use client";

export function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
      {/* Kolom kiri */}
      <div className="lg:col-span-5 rounded-2xl bg-[#0F213E]/90 border border-slate-700/40 p-5 sm:p-6 space-y-5">
        <div className="h-5 w-32 rounded-lg bg-slate-700/60" />
        <div className="h-12 w-full rounded-xl bg-[#081529]" />
        <div className="space-y-4 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="flex justify-between">
                <div className="h-4 w-28 rounded bg-slate-700/50" />
                <div className="h-4 w-12 rounded bg-slate-700/50" />
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800" />
            </div>
          ))}
        </div>
        <div className="h-11 w-full rounded-xl bg-cyan-500/25 mt-2" />
      </div>

      {/* Kolom kanan */}
      <div className="lg:col-span-7 space-y-5">
        {/* Kartu hasil utama */}
        <div className="rounded-2xl bg-[#0F213E]/90 border border-slate-700/40 p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-cyan-500/20" />
            <div className="space-y-2.5">
              <div className="h-3.5 w-36 rounded bg-slate-700/50" />
              <div className="h-7 w-44 rounded bg-slate-700/70" />
              <div className="h-4 w-52 rounded bg-slate-700/40" />
            </div>
          </div>
          <div className="h-12 w-20 rounded-xl bg-cyan-500/20" />
        </div>

        {/* Kartu Penjelasan AI */}
        <div className="rounded-2xl bg-[#0F213E]/90 border border-slate-700/40 p-6 space-y-3">
          <div className="h-4 w-36 rounded bg-slate-700/60" />
          <div className="h-4 w-full rounded bg-slate-700/40" />
          <div className="h-4 w-5/6 rounded bg-slate-700/40" />
          <div className="h-3 w-44 rounded bg-slate-700/30 pt-2" />
        </div>

        {/* Kartu Grafik */}
        <div className="rounded-2xl bg-[#0F213E]/90 border border-slate-700/40 p-6 space-y-4">
          <div className="h-4 w-48 rounded bg-slate-700/60" />
          <div className="h-40 w-full rounded-xl bg-slate-800/60" />
        </div>
      </div>
    </div>
  );
}
