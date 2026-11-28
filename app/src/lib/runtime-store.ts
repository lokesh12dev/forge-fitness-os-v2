import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { eq, lt, or } from "drizzle-orm";
import { db, schema } from "@/db";

const globalRuntime = globalThis as unknown as {
  __forgeRedis?: Redis | null;
  __forgeRatelimit?: Ratelimit | null;
};

function getRedisClient(): Redis | null {
  if (globalRuntime.__forgeRedis !== undefined) return globalRuntime.__forgeRedis;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    globalRuntime.__forgeRedis = null;
    return null;
  }
  const client = new Redis({ url, token });
  globalRuntime.__forgeRedis = client;
  return client;
}

function getRateLimiter(limitPerMin: number): Ratelimit | null {
  const redis = getRedisClient();
  if (!redis) return null;
  if (!globalRuntime.__forgeRatelimit) {
    globalRuntime.__forgeRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limitPerMin, "60 s"),
      prefix: "forge:ratelimit",
    });
  }
  return globalRuntime.__forgeRatelimit;
}

export function isRedisConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim());
}

export async function getKvJson<T>(key: string): Promise<T | null> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const val = await redis.get<T>(key);
      return val ?? null;
    } catch {
      // Fall through cleanly to DB KV store
    }
  }

  try {
    const [row] = await db.select().from(schema.runtimeKv).where(eq(schema.runtimeKv.key, key)).limit(1);
    if (!row) return null;
    if (row.expiresAt !== null && Date.now() >= row.expiresAt) {
      await db.delete(schema.runtimeKv).where(eq(schema.runtimeKv.key, key));
      return null;
    }
    return JSON.parse(row.valueJson) as T;
  } catch {
    return null;
  }
}

export async function setKvJson<T>(key: string, value: T, ttlMs?: number): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    try {
      if (ttlMs && ttlMs > 0) {
        await redis.set(key, value, { px: Math.max(1000, Math.round(ttlMs)) });
      } else {
        await redis.set(key, value);
      }
      return;
    } catch {
      // Fall through cleanly to DB KV store
    }
  }

  try {
    const expiresAt = ttlMs && ttlMs > 0 ? Date.now() + ttlMs : null;
    const valueJson = JSON.stringify(value);
    const [existing] = await db.select({ key: schema.runtimeKv.key }).from(schema.runtimeKv).where(eq(schema.runtimeKv.key, key)).limit(1);
    if (existing) {
      await db.update(schema.runtimeKv).set({ valueJson, expiresAt }).where(eq(schema.runtimeKv.key, key));
    } else {
      await db.insert(schema.runtimeKv).values({ key, valueJson, expiresAt });
    }
  } catch {
    // Non-fatal
  }
}

export async function deleteKvKey(key: string): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.del(key);
      return;
    } catch {
      // Fall through
    }
  }
  try {
    await db.delete(schema.runtimeKv).where(eq(schema.runtimeKv.key, key));
  } catch {
    // Non-fatal
  }
}

export async function checkSlidingRateLimit(
  bucketKey: string,
  limit = 30,
  windowMs = 60_000,
): Promise<boolean> {
  const limiter = getRateLimiter(limit);
  if (limiter) {
    try {
      const res = await limiter.limit(bucketKey);
      return res.success;
    } catch {
      // Fall through to DB sliding window
    }
  }

  const now = Date.now();
  const key = `ratelimit:${bucketKey}`;
  const cutoff = now - windowMs;
  const existing = (await getKvJson<number[]>(key)) ?? [];
  const active = existing.filter((t) => t > cutoff);
  if (active.length >= limit) {
    await setKvJson(key, active, windowMs);
    return false;
  }
  active.push(now);
  await setKvJson(key, active, windowMs);
  return true;
}

export async function cleanupExpiredKv(): Promise<void> {
  try {
    await db.delete(schema.runtimeKv).where(or(lt(schema.runtimeKv.expiresAt, Date.now())));
  } catch {
    // Non-fatal
  }
}
