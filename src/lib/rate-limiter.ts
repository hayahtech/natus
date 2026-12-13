import { supabase } from "@/lib/supabase";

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
  "api:read":       { maxRequests: 60, windowMs: 60_000 },
  "api:write":      { maxRequests: 120,windowMs: 60_000 },
  "api:delete":     { maxRequests: 10, windowMs: 60_000 },
  "export":         { maxRequests: 5,  windowMs: 60_000 },
  "upload":         { maxRequests: 10, windowMs: 60_000 },
};

export class RateLimitError extends Error {
  retryAfterMs: number;
  constructor(retryAfterMs: number) {
    super(`Muitas ações em sequência. Tente de novo em ${Math.ceil(retryAfterMs / 1000)}s.`);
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

// O limite que vale é o do servidor: natus_check_auth_rate_limit fixa 5 por minuto e só aceita "auth:login:<e-mail>".
// Isto é cortesia para o app honesto. Quem chama o Auth direto pula esta função; quem barra é o limite do próprio Auth.
const SERVER_CONFIGS: Record<string, { max: number; windowSecs: number }> = {
  "auth:login":     { max: 5,  windowSecs: 60 },
};

export async function checkRateLimitServer(bucket: string, identifier: string): Promise<void> {
  const cfg = SERVER_CONFIGS[bucket];
  if (!cfg) return;

  const chave = `${bucket}:${identifier.toLowerCase().trim()}`;

  const { error } = await supabase.rpc("natus_check_auth_rate_limit", {
    p_chave: chave,
    p_max: cfg.max,
    p_janela_segs: cfg.windowSecs,
  });

  if (error) {
    if (error.code === "P0001") {
      throw new RateLimitError(cfg.windowSecs * 1000);
    }
    console.error("[rate-limiter] Erro ao verificar server-side rate limit:", error.message);
  }
}
