import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  getRemainingRequests,
  resetBucket,
  RateLimitError,
} from "@/lib/rate-limiter";

describe("rate-limiter", () => {
  beforeEach(() => {
    resetBucket("auth:login");
    resetBucket("api:read");
    resetBucket("custom:test");
  });

  it("permite requests dentro do limite", () => {
    for (let i = 0; i < 5; i++) {
      expect(() => checkRateLimit("auth:login")).not.toThrow();
    }
  });

  it("lança RateLimitError ao exceder limite", () => {
    for (let i = 0; i < 5; i++) checkRateLimit("auth:login");
    expect(() => checkRateLimit("auth:login")).toThrowError(RateLimitError);
  });

  it("RateLimitError carrega retryAfterMs > 0", () => {
    for (let i = 0; i < 5; i++) checkRateLimit("auth:login");
    try {
      checkRateLimit("auth:login");
    } catch (e) {
      expect(e).toBeInstanceOf(RateLimitError);
      expect((e as RateLimitError).retryAfterMs).toBeGreaterThan(0);
    }
  });

  it("getRemainingRequests decai a cada chamada", () => {
    expect(getRemainingRequests("auth:login")).toBe(5);
    checkRateLimit("auth:login");
    expect(getRemainingRequests("auth:login")).toBe(4);
    checkRateLimit("auth:login");
    expect(getRemainingRequests("auth:login")).toBe(3);
  });

  it("resetBucket restaura limite", () => {
    for (let i = 0; i < 5; i++) checkRateLimit("auth:login");
    resetBucket("auth:login");
    expect(getRemainingRequests("auth:login")).toBe(5);
    expect(() => checkRateLimit("auth:login")).not.toThrow();
  });

  it("buckets diferentes são independentes", () => {
    for (let i = 0; i < 5; i++) checkRateLimit("auth:login");
    expect(() => checkRateLimit("api:read")).not.toThrow();
    expect(getRemainingRequests("api:read")).toBe(59);
  });

  it("config customizada sobrescreve defaults", () => {
    checkRateLimit("custom:test", { maxRequests: 2, windowMs: 60_000 });
    checkRateLimit("custom:test", { maxRequests: 2, windowMs: 60_000 });
    expect(() =>
      checkRateLimit("custom:test", { maxRequests: 2, windowMs: 60_000 })
    ).toThrowError(RateLimitError);
  });
});
