interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitEntry>();

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

const DEFAULTS: Record<string, RateLimitConfig> = {
  "auth:login":     { maxRequests: 5,  windowMs: 60_000 },
  "auth:signup":    { maxRequests: 3,  windowMs: 300_000 },
  "auth:magiclink": { maxRequests: 3,  windowMs: 120_000 },
  "api:read":       { maxRequests: 60, windowMs: 60_000 },
  "api:write":      { maxRequests: 20, windowMs: 60_000 },
  "api:delete":     { maxRequests: 10, windowMs: 60_000 },
  "export":         { maxRequests: 5,  windowMs: 60_000 },
  "upload":         { maxRequests: 10, windowMs: 60_000 },
};

export class RateLimitError extends Error {
  retryAfterMs: number;
  constructor(retryAfterMs: number) {
    super(`Rate limit exceeded. Try again in ${Math.ceil(retryAfterMs / 1000)}s`);
    this.name = "RateLimitError";
    this.retryAfterMs = retryAfterMs;
  }
}

export function checkRateLimit(bucket: string, config?: Partial<RateLimitConfig>): void {
  const now = Date.now();
  const cfg = { ...(DEFAULTS[bucket] ?? { maxRequests: 30, windowMs: 60_000 }), ...config };
  const entry = buckets.get(bucket);

  if (!entry || now >= entry.resetAt) {
    buckets.set(bucket, { count: 1, resetAt: now + cfg.windowMs });
    return;
  }

  if (entry.count >= cfg.maxRequests) {
    throw new RateLimitError(entry.resetAt - now);
  }

  entry.count++;
}

export function getRemainingRequests(bucket: string): number {
  const now = Date.now();
  const cfg = DEFAULTS[bucket] ?? { maxRequests: 30, windowMs: 60_000 };
  const entry = buckets.get(bucket);

  if (!entry || now >= entry.resetAt) return cfg.maxRequests;
  return Math.max(0, cfg.maxRequests - entry.count);
}

export function resetBucket(bucket: string): void {
  buckets.delete(bucket);
}
