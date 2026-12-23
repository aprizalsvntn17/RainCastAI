import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RainCast AI — Prediksi Curah Hujan & Asisten Cuaca",
  description:
    "Prakiraan peluang hujan, intensitas curah hujan, tren 7 hari, dan penjelasan AI ramah berbahasa Indonesia berbasis data Open-Meteo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#071324] text-slate-100 antialiased selection:bg-cyan-400/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
