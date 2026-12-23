# RainCast AI

Aplikasi web prediksi curah hujan berbasis data cuaca nyata dari **Open-Meteo** dan penjelasan asisten **AI** dalam Bahasa Indonesia yang ramah dan mudah dipahami.

## Fitur Utama

- **Pencarian Kota & Geolokasi**: Autocomplete kota melalui Open-Meteo Geocoding API serta tombol **"Pakai lokasi saya"** (`navigator.geolocation`), dengan lokasi default **Bandar Lampung**.
- **Kartu Hasil Utama**: Menampilkan kategori cuaca (`Cerah`, `Berawan`, `Gerimis`, `Hujan Sedang`, `Hujan Lebat`), persentase peluang hujan, serta perkiraan curah hujan (`mm`).
- **Grafik Interaktif (Recharts)**:
  - Tren peluang hujan 7 hari ke depan (klik batang hari untuk melihat detail).
  - Prakiraan per jam untuk 24 jam ke depan (peluang hujan `%` dan intensitas `mm`).
- **Penjelasan AI Server-Side (`/api/explain`)**:
  - Mengirimkan ringkasan data cuaca (bukan data mentah penuh) ke server.
  - Menghasilkan 2–3 kalimat santai dalam Bahasa Indonesia berisi waktu paling berisiko dan saran praktis.
  - Dilengkapi **rate limiter** per IP agar `LLM_API_KEY` tidak disalahgunakan.
- **Faktor Cuaca Utama**: Menampilkan suhu, kelembapan udara, tutupan awan, tekanan udara, dan kecepatan angin.
- **Cache 10 Menit & Error Handling**: Cache server-side 10 menit untuk respons Open-Meteo, loading skeleton, penanganan offline, kota tidak ditemukan, dan fallback aman jika LLM gagal.

## Tech Stack

- **Next.js** (App Router) + **TypeScript**
- **Tailwind CSS v4**
- **Recharts** untuk visualisasi grafik
- **Zod** untuk validasi skema API

## Cara Install & Menjalankan Secara Lokal

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Konfigurasi Environment Variable (`.env.local`)**

   Salin file `.env.example` menjadi `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   Lalu isi `LLM_API_KEY` pada `.env.local` (mendukung OpenAI, Google Gemini, Anthropic, atau endpoint OpenAI-compatible seperti Groq/OpenRouter):

   ```env
   LLM_API_KEY=isi_api_key_llm_anda_di_sini
   # Opsional jika memakai Groq / OpenRouter / model tertentu:
   # LLM_PROVIDER=openai
   # LLM_BASE_URL=https://api.openai.com/v1
   # LLM_MODEL=gpt-4o-mini
   ```

   > Catatan: Semua pemanggilan LLM dilakukan di sisi server (`/api/explain`). Jangan pernah menaruh API key dengan prefix `NEXT_PUBLIC_`.

3. **Jalankan mode development**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) di browser.

4. **Build produksi**

   ```bash
   npm run build
   npm start
   ```

## Cara Deploy ke Vercel

1. Push repositori proyek ini ke GitHub / GitLab / Bitbucket.
2. Buka [Vercel Dashboard](https://vercel.com), klik **Add New Project**, lalu pilih repositori Anda.
3. Pada bagian **Environment Variables**, tambahkan:
   - `LLM_API_KEY` (dan opsional `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_MODEL` jika menggunakan provider non-default).
4. Klik **Deploy**. Vercel akan otomatis mendeteksi Next.js dan membangun aplikasi.

## Sumber & Disclaimer

- Data cuaca & geocoding: [Open-Meteo](https://open-meteo.com/)
- Penjelasan teks: AI via `/api/explain`
- **Disclaimer**: Prediksi ini hanya estimasi berbasis data model cuaca global, **bukan pengganti prakiraan resmi BMKG**.
