"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";
import type { GeocodeLocation } from "@/lib/schemas";

export interface SelectedLocation {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
}

interface SearchBarProps {
  currentLocation: SelectedLocation;
  onSelectLocation: (loc: SelectedLocation) => void;
  onRefresh: () => void;
  isLoadingForecast: boolean;
  isOffline: boolean;
  inputId?: string;
}

export function SearchBar({
  currentLocation,
  onSelectLocation,
  onRefresh,
  isLoadingForecast,
  isOffline,
  inputId = "city-search-input",
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounce pencarian kota ke /api/geocode
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          results?: GeocodeLocation[];
          error?: string;
        };

        if (!res.ok) {
          setSearchError(data.error ?? "Gagal mencari kota.");
          setResults([]);
        } else if (!data.results || data.results.length === 0) {
          setSearchError("Kota tidak ditemukan. Coba nama kota lain.");
          setResults([]);
        } else {
          setResults(data.results);
          setSearchError(null);
        }
        setIsOpen(true);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setSearchError(
          isOffline
            ? "Anda sedang offline. Periksa koneksi internet."
            : "Gagal mencari lokasi. Coba lagi."
        );
        setResults([]);
        setIsOpen(true);
      } finally {
        setIsSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOffline]);

  function handleChooseCity(item: GeocodeLocation) {
    const regionParts = [item.admin1, item.country].filter(Boolean);
    onSelectLocation({
      name: item.name,
      region: regionParts.join(", "),
      latitude: item.latitude,
      longitude: item.longitude,
    });
    setQuery("");
    setResults([]);
    setSearchError(null);
    setGeoError(null);
    setIsOpen(false);
  }

  function handleUseMyLocation() {
    setGeoError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Browser Anda tidak mendukung geolokasi.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        onSelectLocation({
          name: "Lokasi Saya",
          region: `${position.coords.latitude.toFixed(2)}, ${position.coords.longitude.toFixed(2)}`,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setQuery("");
        setIsOpen(false);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            "Izin lokasi ditolak. Aktifkan izin lokasi browser atau cari nama kota."
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoError("Gagal mendeteksi lokasi tepat waktu. Coba lagi.");
        } else {
          setGeoError("Tidak dapat mengambil lokasi perangkat saat ini.");
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }

  return (
    <div ref={containerRef} className="space-y-3">
      {/* Bar lokasi aktif + tombol "Pakai lokasi saya" seperti desain referensi */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#081529] border border-slate-700/50 px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="h-4 w-4 shrink-0 text-cyan-400" />
          <span className="text-sm font-medium text-slate-100 truncate">
            Lokasi: <span className="text-white font-semibold">{currentLocation.name}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={isLocating || isLoadingForecast}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-cyan-400 hover:text-cyan-300 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          {isLocating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Mendeteksi...
            </>
          ) : (
            <>
              <LocateFixed className="h-3.5 w-3.5" />
              Pakai lokasi saya
            </>
          )}
        </button>
      </div>

      {/* Input pencarian kota dengan autocomplete */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            id={inputId}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => {
              if (query.trim().length >= 2) setIsOpen(true);
            }}
            placeholder="Cari kota lain (mis. Jakarta, Bandung, Surabaya)..."
            aria-label="Cari nama kota"
            autoComplete="off"
            className="w-full rounded-xl bg-[#081529] border border-slate-700/60 pl-10 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50 transition"
          />
          {isSearching ? (
            <Loader2 className="absolute right-3.5 h-4 w-4 animate-spin text-cyan-400" />
          ) : query.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setSearchError(null);
                setIsOpen(false);
              }}
              aria-label="Bersihkan pencarian"
              className="absolute right-3 text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Dropdown hasil autocomplete */}
        {isOpen && query.trim().length >= 2 && (
          <div className="absolute z-30 mt-1.5 w-full rounded-xl bg-[#0b1b35] border border-slate-700/80 shadow-2xl overflow-hidden">
            {isSearching && results.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-300 flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                Mencari kota...
              </div>
            ) : searchError ? (
              <div className="px-4 py-3 text-xs text-amber-300">
                {searchError}
              </div>
            ) : (
              <ul className="max-h-60 overflow-y-auto divide-y divide-slate-800/80">
                {results.map((item) => {
                  const subtitle = [item.admin1, item.country]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleChooseCity(item)}
                        className="w-full text-left px-4 py-2.5 hover:bg-cyan-500/10 transition flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-100 truncate">
                            {item.name}
                          </p>
                          {subtitle && (
                            <p className="text-xs text-slate-400 truncate">
                              {subtitle}
                            </p>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-cyan-400 shrink-0">
                          Pilih
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {geoError && (
        <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/20 rounded-lg px-3 py-2">
          {geoError}
        </p>
      )}

      {/* Tombol CTA biru cyan terang seperti desain */}
      <button
        type="button"
        onClick={onRefresh}
        disabled={isLoadingForecast}
        className="w-full rounded-xl bg-[#2DD4FF] hover:bg-[#5ce0ff] active:scale-[0.99] text-[#041224] font-bold text-sm py-2.5 px-4 shadow-lg shadow-cyan-500/15 transition cursor-pointer disabled:opacity-60"
      >
        {isLoadingForecast ? "Memuat data cuaca..." : "Perbarui prediksi"}
      </button>
    </div>
  );
}
