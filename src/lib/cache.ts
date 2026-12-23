interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 menit
const MAX_ENTRIES = 200;

/**
 * Cache in-memory sederhana dengan TTL 10 menit untuk respons Open-Meteo
 * agar mengurangi panggilan berulang dan menjaga performa.
 */
class MemoryTtlCache {
  private store = new Map<string, CacheEntry<unknown>>();

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number = DEFAULT_TTL_MS): void {
    if (this.store.size >= MAX_ENTRIES) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }
}

// Gunakan globalThis agar cache bertahan antar hot-reload saat mode dev
const globalForCache = globalThis as unknown as {
  __raincastCache?: MemoryTtlCache;
};

export const weatherCache =
  globalForCache.__raincastCache ?? (globalForCache.__raincastCache = new MemoryTtlCache());
