/**
 * In-memory sliding-window + lockout backoff limiter for auth & public endpoints.
 * Production uses Upstash Redis when configured; this provides deterministic local & test enforcement.
 */
interface Bucket {
  failures: number;
  lockedUntilMs: number;
  windowStartMs: number;
  count: number;
}

const buckets = new Map<string, Bucket>();

export function checkAuthLockout(key: string, nowMs = Date.now()): { allowed: boolean; retryAfterSec: number } {
  const b = buckets.get(key);
  if (!b) return { allowed: true, retryAfterSec: 0 };
  if (b.lockedUntilMs > nowMs) {
    return { allowed: false, retryAfterSec: Math.ceil((b.lockedUntilMs - nowMs) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordAuthFailure(key: string, nowMs = Date.now()): { locked: boolean; retryAfterSec: number } {
  const existing = buckets.get(key) ?? { failures: 0, lockedUntilMs: 0, windowStartMs: nowMs, count: 0 };
  existing.failures += 1;
  if (existing.failures >= 5) {
    const backoffMs = Math.min(15 * 60_000, 15_000 * Math.pow(2, existing.failures - 5));
    existing.lockedUntilMs = nowMs + backoffMs;
    buckets.set(key, existing);
    return { locked: true, retryAfterSec: Math.ceil(backoffMs / 1000) };
  }
  buckets.set(key, existing);
  return { locked: false, retryAfterSec: 0 };
}

export function clearAuthFailures(key: string): void {
  buckets.delete(key);
}
