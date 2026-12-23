"use client";

const RAIN_DROPS = [
  { left: "4%", height: 54, duration: 5.2, delay: -1.1 },
  { left: "9%", height: 42, duration: 4.4, delay: -3.2 },
  { left: "15%", height: 64, duration: 6.1, delay: -0.5 },
  { left: "21%", height: 48, duration: 4.8, delay: -2.4 },
  { left: "27%", height: 58, duration: 5.5, delay: -4.1 },
  { left: "34%", height: 38, duration: 4.2, delay: -1.7 },
  { left: "41%", height: 66, duration: 6.4, delay: -2.9 },
  { left: "48%", height: 46, duration: 4.9, delay: -0.8 },
  { left: "55%", height: 52, duration: 5.3, delay: -3.6 },
  { left: "62%", height: 60, duration: 5.9, delay: -1.4 },
  { left: "69%", height: 44, duration: 4.6, delay: -2.2 },
  { left: "76%", height: 56, duration: 5.7, delay: -4.5 },
  { left: "83%", height: 40, duration: 4.3, delay: -0.9 },
  { left: "90%", height: 62, duration: 6.0, delay: -3.0 },
  { left: "96%", height: 48, duration: 4.7, delay: -1.9 },
];

export function RainBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Cahaya radial lembut di bagian atas */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="absolute bottom-0 right-0 h-[340px] w-[480px] rounded-full bg-blue-600/10 blur-[120px]" />

      {/* Tetesan hujan halus */}
      {RAIN_DROPS.map((drop, idx) => (
        <span
          key={idx}
          className="rain-drop"
          style={{
            left: drop.left,
            height: `${drop.height}px`,
            animationDuration: `${drop.duration}s`,
            animationDelay: `${drop.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
