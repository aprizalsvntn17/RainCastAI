"use client";

import { Sparkles, RefreshCw, AlertCircle } from "lucide-react";

interface AiExplanationProps {
  explanation: string | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function AiExplanation({
  explanation,
  isLoading,
  error,
  onRetry,
}: AiExplanationProps) {
  return (
    <section
      aria-label="Penjelasan AI"
      className="rounded-2xl bg-[#0F213E]/95 border border-slate-700/40 p-5 sm:p-6 shadow-xl space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-[#2DD4FF]">
            <Sparkles className="h-4 w-4" />
          </span>
          <h3 className="text-sm sm:text-base font-bold text-white">
            Penjelasan AI
          </h3>
        </div>

        {error && !isLoading && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba lagi
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2 animate-pulse py-1">
          <div className="h-3.5 w-full rounded bg-slate-700/60" />
          <div className="h-3.5 w-11/12 rounded bg-slate-700/50" />
          <div className="h-3.5 w-3/4 rounded bg-slate-700/40" />
        </div>
      ) : error ? (
        <div className="flex items-start gap-2.5 rounded-xl bg-[#081529]/80 border border-amber-400/25 px-3.5 py-3 text-xs sm:text-sm text-slate-200">
          <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium text-amber-200">{error}</p>
            <p className="text-xs text-slate-400">
              Data cuaca dan grafik dari Open-Meteo tetap ditampilkan secara lengkap.
            </p>
          </div>
        </div>
      ) : explanation ? (
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-100">
          {explanation}
        </p>
      ) : (
        <p className="text-sm text-slate-400">
          Memuat ringkasan cuaca dari asisten AI...
        </p>
      )}

      <div className="pt-1 flex items-center justify-between text-[11px] sm:text-xs text-slate-400 border-t border-slate-700/40">
        <span>Data: Open-Meteo - Penjelasan: AI</span>
      </div>
    </section>
  );
}
