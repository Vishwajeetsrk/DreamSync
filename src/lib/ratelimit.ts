import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

/**
 * DreamSync Global Rate Limiting Engine
 * Uses Upstash Redis when configured with automatic graceful in-memory fallback.
 * Never crashes or silently allows unlimited requests when Redis is unavailable.
 */

const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim() || '';
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || '';

export const isRedisConfigured = Boolean(
  redisUrl &&
  redisToken &&
  (redisUrl.startsWith('https://') || redisUrl.startsWith('http://'))
);

if (!isRedisConfigured && process.env.NODE_ENV !== 'test') {
  console.warn('[RATELIMIT] Upstash Redis credentials missing or invalid. Using bounded in-memory fallback.');
}

const redisClient = isRedisConfigured
  ? new Redis({ url: redisUrl, token: redisToken })
  : null;

export const redis = redisClient;

// ─── Bounded In-Memory Sliding Window Fallback ──────────────────────
interface MemoryBucket {
  timestamps: number[];
}

const memoryBuckets = new Map<string, MemoryBucket>();
const MAX_BUCKETS = 10_000;

function checkMemoryLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { success: boolean; limit: number; remaining: number; reset: number } {
  const now = Date.now();
  const windowStart = now - windowMs;

  // Prevent unbounded memory growth
  if (memoryBuckets.size > MAX_BUCKETS) {
    const oldestKey = memoryBuckets.keys().next().value;
    if (oldestKey) memoryBuckets.delete(oldestKey);
  }

  let bucket = memoryBuckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    memoryBuckets.set(key, bucket);
  }

  bucket.timestamps = bucket.timestamps.filter((t) => t > windowStart);

  if (bucket.timestamps.length >= maxRequests) {
    const oldestInWindow = bucket.timestamps[0] ?? now;
    return {
      success: false,
      limit: maxRequests,
      remaining: 0,
      reset: oldestInWindow + windowMs,
    };
  }

  bucket.timestamps.push(now);
  return {
    success: true,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    reset: now + windowMs,
  };
}

function createLimiter(
  prefix: string,
  maxRequests: number,
  windowStr: `${number} s` | `${number} m` | `${number} h`,
  windowMs: number
) {
  const upstash = redisClient
    ? new Ratelimit({
        redis: redisClient,
        limiter: Ratelimit.slidingWindow(maxRequests, windowStr),
        analytics: false,
        prefix,
      })
    : null;

  return {
    async limit(identifier: string) {
      const fullKey = `${prefix}:${identifier}`;
      if (upstash) {
        try {
          return await upstash.limit(identifier);
        } catch (err) {
          console.warn(`[RATELIMIT] Redis error for ${prefix}, using in-memory fallback:`, err);
          return checkMemoryLimit(fullKey, maxRequests, windowMs);
        }
      }
      return checkMemoryLimit(fullKey, maxRequests, windowMs);
    },
  };
}

// 1. Global Standard Rate Limit (60 requests per 10 seconds per IP)
export const globalRateLimit = createLimiter('ds:ratelimit:global', 60, '10 s', 10_000);

// 2. High-Depth AI Tool Rate Limit (15 requests per minute per IP/user)
export const toolRateLimit = createLimiter('ds:ratelimit:tool', 15, '1 m', 60_000);

// 3. Auth Attempt Rate Limit (10 attempts per 15 minutes — hardened from 1000)
export const authRateLimit = createLimiter('ds:ratelimit:auth', 10, '15 m', 15 * 60_000);

// 4. Upload Rate Limit (10 uploads per 10 minutes)
export const uploadRateLimit = createLimiter('ds:ratelimit:upload', 10, '10 m', 10 * 60_000);

// 5. Safe Redis get/set wrappers that never throw when Redis is unconfigured
export async function safeRedisGet<T>(key: string): Promise<T | null> {
  if (!redisClient) return null;
  try {
    return await redisClient.get<T>(key);
  } catch (err) {
    console.warn('[REDIS] GET failed:', key, err);
    return null;
  }
}

export async function safeRedisSet<T>(
  key: string,
  value: T,
  exSeconds?: number
): Promise<boolean> {
  if (!redisClient) return false;
  try {
    if (exSeconds) {
      await redisClient.set(key, value, { ex: exSeconds });
    } else {
      await redisClient.set(key, value);
    }
    return true;
  } catch (err) {
    console.warn('[REDIS] SET failed:', key, err);
    return false;
  }
}

export async function pingRedis(): Promise<{ ok: boolean; latencyMs: number; error?: string; configured: boolean }> {
  if (!isRedisConfigured || !redisClient) {
    return { ok: false, latencyMs: 0, configured: false, error: 'UPSTASH_REDIS_REST_URL / TOKEN not configured' };
  }
  const start = Date.now();
  try {
    const res = await redisClient.ping();
    return { ok: res === 'PONG', latencyMs: Date.now() - start, configured: true };
  } catch (err: unknown) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      configured: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
