"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, RefreshCw, WifiOff } from "lucide-react";
import { AiExplanation } from "@/components/AiExplanation";
import { ForecastChart } from "@/components/ForecastChart";
import {
  AboutModal,
  HistoryModal,
  type HistoryEntry,
} from "@/components/InfoModals";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { NavHeader, type ActiveNavTab } from "@/components/NavHeader";
import { RainBackground } from "@/components/RainBackground";
import { ResultCard } from "@/components/ResultCard";
import { SearchBar, type SelectedLocation } from "@/components/SearchBar";
import {
  FactorSummaryCard,
  WeatherFactorsSliders,
} from "@/components/WeatherFactors";
import { buildDaySummary } from "@/lib/rain-rules";
import type { ExplainRequest, ProcessedForecast } from "@/lib/schemas";

const DEFAULT_LOCATION: SelectedLocation = {
  name: "Bandar Lampung",
  region: "Lampung, Indonesia",
  latitude: -5.4292,
  longitude: 105.2611,
};

const HISTORY_STORAGE_KEY = "raincast_history_v1";

export default function HomePage() {
  const [location, setLocation] = useState<SelectedLocation>(DEFAULT_LOCATION);
  const [forecast, setForecast] = useState<ProcessedForecast | null>(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(1); // Default: Besok
  const [isLoadingForecast, setIsLoadingForecast] = useState<boolean>(true);
  const [forecastError, setForecastError] = useState<string | null>(null);

  const [explanation, setExplanation] = useState<string | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveNavTab>("prediksi");
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const searchSectionRef = useRef<HTMLDivElement>(null);

  // Pantau status koneksi browser (online/offline)
  useEffect(() => {
    setIsOffline(typeof navigator !== "undefined" && !navigator.onLine);
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Muat riwayat pencarian dari localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as HistoryEntry[];
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, []);

  const saveHistory = useCallback(
    (loc: SelectedLocation, category: string, probPct: number) => {
      setHistory((prev) => {
        const next: HistoryEntry[] = [
          {
            ...loc,
            lastCategory: category,
            lastProbabilityPct: probPct,
            viewedAt: new Date().toISOString(),
          },
          ...prev.filter(
            (item) =>
              !(
                item.name === loc.name &&
                Math.abs(item.latitude - loc.latitude) < 0.05 &&
                Math.abs(item.longitude - loc.longitude) < 0.05
              )
          ),
        ].slice(0, 8);
        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Abaikan quota error
        }
        return next;
      });
    },
    []
  );

  const fetchForecast = useCallback(
    async (targetLoc: SelectedLocation) => {
      setIsLoadingForecast(true);
      setForecastError(null);

      try {
        const params = new URLSearchParams({
          lat: String(targetLoc.latitude),
          lon: String(targetLoc.longitude),
          name: targetLoc.name,
          region: targetLoc.region,
        });
        const res = await fetch(`/api/forecast?${params.toString()}`);
        const data = (await res.json()) as ProcessedForecast & {
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error ?? "Gagal memuat prakiraan cuaca.");
        }

        setForecast(data);
        const defaultIdx = data.daily7d.length > 1 ? 1 : 0;
        setSelectedDayIndex(defaultIdx);

        const targetDay = data.daily7d[defaultIdx];
        if (targetDay) {
          saveHistory(
            targetLoc,
            targetDay.category,
            targetDay.precipitationProbabilityMax
          );
        }
      } catch (err) {
        const message =
          typeof navigator !== "undefined" && !navigator.onLine
            ? "Koneksi internet terputus. Periksa jaringan Anda lalu coba lagi."
            : err instanceof Error
            ? err.message
            : "Gagal mengambil data cuaca Open-Meteo.";
        setForecastError(message);
      } finally {
        setIsLoadingForecast(false);
      }
    },
    [saveHistory]
  );

  // Muat data awal Bandar Lampung
  useEffect(() => {
    void fetchForecast(DEFAULT_LOCATION);
  }, [fetchForecast]);

  // Hitung ringkasan hari terpilih
  const summary = useMemo(() => {
    if (!forecast) return null;
    return buildDaySummary(forecast, selectedDayIndex);
  }, [forecast, selectedDayIndex]);

  const fetchAiExplanation = useCallback(async (payload: ExplainRequest) => {
    setIsLoadingAi(true);
    setAiError(null);
    setExplanation(null);

    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        explanation?: string;
        error?: string;
      };

      if (!res.ok || !data.explanation) {
        throw new Error(
          data.error ?? "Penjelasan AI gagal dimuat saat ini."
        );
      }

      setExplanation(data.explanation);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Gagal menghubungi layanan penjelasan AI."
      );
    } finally {
      setIsLoadingAi(false);
    }
  }, []);

  // Panggil /api/explain setiap ringkasan hari berubah
  useEffect(() => {
    if (!summary) return;
    void fetchAiExplanation(summary.explainPayload);
  }, [summary, fetchAiExplanation]);

  function handleSelectLocation(nextLoc: SelectedLocation) {
    setLocation(nextLoc);
    void fetchForecast(nextLoc);
  }

  function scrollToSearch() {
    searchSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      const el = document.getElementById("city-search-input");
      el?.focus();
    }, 350);
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-[#071324] text-slate-100 overflow-x-hidden">
      <RainBackground />

      <NavHeader
        currentCityName={location.name}
        activeModal={activeTab}
        onSelectTab={setActiveTab}
        historyCount={history.length}
      />

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-10 space-y-6">
        {/* Hero Heading sesuai desain referensi */}
        <section className="space-y-1.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Besok hujan nggak?
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            Pilih lokasi untuk melihat peluang hujan nyata, intensitas curah
            hujan, tren 7 hari, dan penjelasan santai dari AI.
          </p>
        </section>

        {/* Banner status offline */}
        {isOffline && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 px-4 py-3 text-xs sm:text-sm text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Anda sedang offline. Beberapa pembaruan cuaca dan penjelasan AI
              membutuhkan koneksi internet.
            </span>
          </div>
        )}

        {/* State loading awal */}
        {isLoadingForecast && !forecast ? (
          <LoadingSkeleton />
        ) : forecastError && !forecast ? (
          /* Error state penuh bila gagal muat awal */
          <div className="rounded-2xl bg-[#0F213E]/95 border border-rose-500/30 p-6 sm:p-8 text-center space-y-4">
            <AlertTriangle className="h-10 w-10 text-amber-400 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">
                Gagal memuat data cuaca
              </h2>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                {forecastError}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchForecast(location)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2DD4FF] hover:bg-[#5ce0ff] text-[#041224] font-bold text-sm px-5 py-2.5 transition cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Coba lagi
            </button>
          </div>
        ) : forecast && summary ? (
          <div className="space-y-5">
            {forecastError && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-4 py-3 text-xs sm:text-sm text-rose-200 flex items-center justify-between gap-3">
                <span>{forecastError}</span>
                <button
                  type="button"
                  onClick={() => void fetchForecast(location)}
                  className="font-semibold text-white underline shrink-0 cursor-pointer"
                >
                  Muat ulang
                </button>
              </div>
            )}

            {/* Grid utama: kiri (Data cuaca + pencarian), kanan (Hasil + AI + Faktor + Grafik) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Kolom Kiri */}
              <aside
                ref={searchSectionRef}
                className="lg:col-span-5 rounded-2xl bg-[#0F213E]/95 border border-slate-700/40 p-5 sm:p-6 shadow-xl space-y-5 order-2 lg:order-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Data cuaca
                  </h2>
                  {forecast.cached && (
                    <span className="rounded-full bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                      Cache 10m
                    </span>
                  )}
                </div>

                <SearchBar
                  currentLocation={location}
                  onSelectLocation={handleSelectLocation}
                  onRefresh={() => void fetchForecast(location)}
                  isLoadingForecast={isLoadingForecast}
                  isOffline={isOffline}
                />

                {/* Pilihan cepat Hari Ini / Besok */}
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Periode prakiraan
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {forecast.daily7d.slice(0, 3).map((d, idx) => (
                      <button
                        key={d.date}
                        type="button"
                        onClick={() => setSelectedDayIndex(idx)}
                        className={`rounded-xl px-2.5 py-2 text-xs font-semibold border transition cursor-pointer ${
                          selectedDayIndex === idx
                            ? "bg-cyan-500/20 border-[#2DD4FF] text-white"
                            : "bg-[#081529] border-slate-700/50 text-slate-300 hover:border-slate-500"
                        }`}
                      >
                        {d.dayFull}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Indikator parameter cuaca utama (desktop & lengkap) */}
                <WeatherFactorsSliders
                  avgTempC={summary.avgTempC}
                  avgHumidityPct={summary.avgHumidityPct}
                  avgPressureHpa={summary.avgPressureHpa}
                  avgCloudCoverPct={summary.avgCloudCoverPct}
                  avgWindSpeedKmh={summary.avgWindSpeedKmh}
                />
              </aside>

              {/* Kolom Kanan */}
              <div className="lg:col-span-7 space-y-5 order-1 lg:order-2">
                <ResultCard
                  day={summary.day}
                  riskyWindow={summary.riskyWindow}
                  locationName={location.name}
                />

                <AiExplanation
                  explanation={explanation}
                  isLoading={isLoadingAi}
                  error={aiError}
                  onRetry={() => void fetchAiExplanation(summary.explainPayload)}
                />

                <FactorSummaryCard
                  factors={summary.factors}
                  avgTempC={summary.avgTempC}
                  avgHumidityPct={summary.avgHumidityPct}
                  avgCloudCoverPct={summary.avgCloudCoverPct}
                  avgPressureHpa={summary.avgPressureHpa}
                />

                <ForecastChart
                  daily7d={forecast.daily7d}
                  hourly24h={forecast.hourly24h}
                  selectedDayIndex={selectedDayIndex}
                  onSelectDay={setSelectedDayIndex}
                />

                {/* Tombol CTA bawah khusus mobile sesuai desain referensi */}
                <div className="lg:hidden pt-1">
                  <button
                    type="button"
                    onClick={scrollToSearch}
                    className="w-full rounded-xl bg-[#2DD4FF] hover:bg-[#5ce0ff] text-[#041224] font-bold text-sm py-3 px-4 shadow-lg shadow-cyan-500/20 transition cursor-pointer"
                  >
                    Ubah lokasi &amp; cek prediksi ulang
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </main>

      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pb-8 pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400 border-t border-slate-800/70">
        <p>
          Prediksi ini hanya estimasi berbasis data model cuaca, bukan
          pengganti prakiraan resmi BMKG.
        </p>
        <p className="text-slate-300 font-medium shrink-0">
          Data: Open-Meteo - Penjelasan: AI
        </p>
      </footer>

      <HistoryModal
        isOpen={activeTab === "riwayat"}
        entries={history}
        onClose={() => setActiveTab("prediksi")}
        onSelect={handleSelectLocation}
        onClear={() => {
          setHistory([]);
          try {
            localStorage.removeItem(HISTORY_STORAGE_KEY);
          } catch {
            // Abaikan
          }
        }}
      />

      <AboutModal
        isOpen={activeTab === "tentang"}
        onClose={() => setActiveTab("prediksi")}
      />
    </div>
  );
}
