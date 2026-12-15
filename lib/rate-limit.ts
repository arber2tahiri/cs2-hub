type Bucket = { count: number; resetAt: number };

const globalForLimiter = globalThis as unknown as { __cs2hubRateBuckets?: Map<string, Bucket> };
const buckets = (globalForLimiter.__cs2hubRateBuckets ??= new Map<string, Bucket>());

export type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

/**
 * Token-bucket rate limiter.
 *
 * In-memory by default (per process). For multi-instance production deployments
 * set UPSTASH_REDIS_REST_URL/TOKEN; this function then uses a fixed-window
 * counter through the Upstash REST API.
 */
export async function rateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000,
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    try {
      const redisKey = `cs2hub:rl:${key}:${Math.floor(Date.now() / windowMs)}`;
      const res = await fetch(`${redisUrl}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${redisToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", redisKey],
          ["PEXPIRE", redisKey, String(windowMs)],
        ]),
        signal: AbortSignal.timeout(3_000),
      });
      if (res.ok) {
        const data = (await res.json()) as Array<{ result: number }>;
        const count = Number(data[0]?.result ?? 1);
        return {
          success: count <= limit,
          limit,
          remaining: Math.max(0, limit - count),
          resetAt: (Math.floor(Date.now() / windowMs) + 1) * windowMs,
        };
      }
    } catch {
      // Fail open to the in-memory limiter below.
    }
  }

  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { success: true, limit, remaining: limit - 1, resetAt };
  }
  existing.count += 1;
  return {
    success: existing.count <= limit,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function getClientIp(headersList: Headers): string {
  return (
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headersList.get("x-real-ip") ||
    "unknown"
  );
}
