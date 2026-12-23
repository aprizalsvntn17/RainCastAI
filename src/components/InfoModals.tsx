"use client";

import { Clock, MapPin, Trash2, X } from "lucide-react";
import type { SelectedLocation } from "./SearchBar";

export interface HistoryEntry extends SelectedLocation {
  lastCategory: string;
  lastProbabilityPct: number;
  viewedAt: string;
}

interface HistoryModalProps {
  isOpen: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onSelect: (loc: SelectedLocation) => void;
  onClear: () => void;
}

export function HistoryModal({
  isOpen,
  entries,
  onClose,
  onSelect,
  onClear,
}: HistoryModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Riwayat Pencarian Lokasi"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#0F213E] border border-slate-700/70 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#2DD4FF]" />
            <h2 className="text-base font-bold text-white">Riwayat Lokasi</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup riwayat"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 max-h-80 overflow-y-auto space-y-2">
          {entries.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              Belum ada riwayat pencarian kota.
            </p>
          ) : (
            entries.map((entry) => (
              <button
                key={`${entry.name}-${entry.latitude.toFixed(2)}-${entry.longitude.toFixed(2)}`}
                type="button"
                onClick={() => {
                  onSelect({
                    name: entry.name,
                    region: entry.region,
                    latitude: entry.latitude,
                    longitude: entry.longitude,
                  });
                  onClose();
                }}
                className="w-full text-left rounded-xl bg-[#081529] hover:bg-cyan-500/10 border border-slate-700/50 px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white flex items-center gap-1.5 truncate">
                    <MapPin className="h-3.5 w-3.5 text-[#2DD4FF] shrink-0" />
                    {entry.name}
                  </p>
                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {entry.lastCategory} • {entry.region || "Koordinat terdeteksi"}
                  </p>
                </div>
                <span className="text-base font-extrabold text-[#2DD4FF] shrink-0">
                  {entry.lastProbabilityPct}%
                </span>
              </button>
            ))
          )}
        </div>

        {entries.length > 0 && (
          <div className="px-5 py-3 border-t border-slate-700/50 flex justify-end">
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus riwayat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tentang Model RainCast AI"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0F213E] border border-slate-700/70 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
          <h2 className="text-base font-bold text-white">
            Tentang Model &amp; Sumber Data
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup informasi model"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-slate-200 leading-relaxed max-h-[75vh] overflow-y-auto">
          <div>
            <h3 className="font-bold text-[#2DD4FF] mb-1">
              1. Data Prakiraan Nyata (Open-Meteo)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              RainCast AI mengambil data prakiraan cuaca 7 hari dan per jam dari
              Open-Meteo (suhu, kelembapan, peluang hujan, curah hujan mm,
              tutupan awan, tekanan permukaan, dan kecepatan angin). Respons
              disimpan di cache server selama 10 menit.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-[#2DD4FF] mb-1">
              2. Aturan Kategori Intensitas Hujan
            </h3>
            <ul className="text-xs sm:text-sm text-slate-300 space-y-1 list-disc pl-5">
              <li>
                <strong className="text-white">Hujan Lebat:</strong> curah hujan
                &ge; 20 mm (peluang &ge; 50%) atau &ge; 35 mm.
              </li>
              <li>
                <strong className="text-white">Hujan Sedang:</strong> curah
                hujan &ge; 5 mm (peluang &ge; 40%) atau &ge; 2,5 mm (peluang
                &ge; 70%).
              </li>
              <li>
                <strong className="text-white">Gerimis:</strong> curah hujan
                &ge; 0,5 mm (peluang &ge; 25%) atau &gt; 0 mm (peluang &ge; 45%).
              </li>
              <li>
                <strong className="text-white">Berawan:</strong> curah hujan
                &lt; 0,5 mm dengan peluang &ge; 20% atau tutupan awan &ge; 55%.
              </li>
              <li>
                <strong className="text-white">Cerah:</strong> kondisi kering
                dengan peluang hujan rendah dan awan tipis.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-[#2DD4FF] mb-1">
              3. Penjelasan Asisten AI
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              Ringkasan data cuaca dikirim ke endpoint server-side{" "}
              <code className="text-cyan-300">/api/explain</code> untuk dirangkum
              menjadi 2–3 kalimat santai dalam Bahasa Indonesia tanpa mengarang
              angka.
            </p>
          </div>

          <div className="rounded-xl bg-[#081529] border border-amber-400/25 p-3 text-xs text-amber-200">
            <strong>Disclaimer:</strong> Prediksi ini hanya estimasi berbasis
            data model cuaca global dan asisten AI, bukan pengganti prakiraan
            resmi BMKG.
          </div>
        </div>
      </div>
    </div>
  );
}
