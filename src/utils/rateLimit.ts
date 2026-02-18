// Lightweight in-memory rate limiter for API protection in a single runtime instance.
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __conversoRateLimitStore?: Map<string, RateLimitEntry>;
};

const store =
  globalStore.__conversoRateLimitStore ??
  (globalStore.__conversoRateLimitStore = new Map<string, RateLimitEntry>());

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000,
): RateLimitResult {
  const now = Date.now();
  const current = store.get(key);

  if (!current || current.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return { success: true, remaining: limit - 1, resetAt };
  }

  current.count += 1;
  store.set(key, current);

  return {
    success: current.count <= limit,
    remaining: Math.max(0, limit - current.count),
    resetAt: current.resetAt,
  };
}
