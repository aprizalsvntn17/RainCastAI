interface RateRecord {
  timestamps: number[];
}

const WINDOW_MS = 60 * 1000; // 1 menit
const MAX_REQUESTS_PER_WINDOW = 10;

const globalForRateLimit = globalThis as unknown as {
  __raincastRateLimit?: Map<string, RateRecord>;
};

const store =
  globalForRateLimit.__raincastRateLimit ??
  (globalForRateLimit.__raincastRateLimit = new Map<string, RateRecord>());

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Rate limiter sliding-window sederhana berbasis IP untuk melindungi /api/explain
 * agar API key LLM tidak disalahgunakan.
 */
export function checkRateLimit(clientKey: string): RateLimitResult {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  const existing = store.get(clientKey);
  const recent = existing ? existing.timestamps.filter((ts) => ts > cutoff) : [];

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    store.set(clientKey, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  store.set(clientKey, { timestamps: recent });

  // Pembersihan ringan bila map membesar
  if (store.size > 1000) {
    for (const [k, v] of store.entries()) {
      if (v.timestamps.every((ts) => ts <= cutoff)) {
        store.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - recent.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-client";
}
