"use client";

import { CloudRain, History, Info } from "lucide-react";

export type ActiveNavTab = "prediksi" | "riwayat" | "tentang";

interface NavHeaderProps {
  currentCityName: string;
  activeModal: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  historyCount: number;
}

export function NavHeader({
  currentCityName,
  activeModal,
  onSelectTab,
  historyCount,
}: NavHeaderProps) {
  return (
    <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-4">
      <button
        type="button"
        onClick={() => onSelectTab("prediksi")}
        className="flex items-center gap-2 text-left cursor-pointer group"
      >
        <CloudRain className="h-5 w-5 text-[#2DD4FF] transition-transform group-hover:scale-105" />
        <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#2DD4FF]">
          RainCast AI
        </span>
      </button>

      {/* Navigasi Desktop */}
      <nav aria-label="Navigasi utama" className="hidden sm:flex items-center gap-6 text-sm font-medium">
        <button
          type="button"
          onClick={() => onSelectTab("prediksi")}
          className={`transition cursor-pointer ${
            activeModal === "prediksi"
              ? "text-white font-semibold"
              : "text-slate-300 hover:text-white"
          }`}
        >
          Prediksi
        </button>
        <button
          type="button"
          onClick={() => onSelectTab("riwayat")}
          className={`transition cursor-pointer flex items-center gap-1.5 ${
            activeModal === "riwayat"
              ? "text-[#2DD4FF] font-semibold"
              : "text-slate-300 hover:text-white"
          }`}
        >
          Riwayat
          {historyCount > 0 && (
            <span className="rounded-full bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-[#2DD4FF]">
              {historyCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => onSelectTab("tentang")}
          className={`transition cursor-pointer ${
            activeModal === "tentang"
              ? "text-[#2DD4FF] font-semibold"
              : "text-slate-300 hover:text-white"
          }`}
        >
          Tentang Model
        </button>
      </nav>

      {/* Status Kota & Akses Cepat di Mobile (sesuai desain referensi) */}
      <div className="flex sm:hidden items-center gap-2.5">
        <span className="text-xs font-medium text-slate-300 truncate max-w-[130px]">
          {currentCityName}
        </span>
        <button
          type="button"
          onClick={() => onSelectTab("riwayat")}
          aria-label="Riwayat lokasi"
          className="rounded-lg bg-[#0F213E] border border-slate-700/50 p-1.5 text-slate-300 hover:text-white"
        >
          <History className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onSelectTab("tentang")}
          aria-label="Tentang model"
          className="rounded-lg bg-[#0F213E] border border-slate-700/50 p-1.5 text-slate-300 hover:text-white"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
