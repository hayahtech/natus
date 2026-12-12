import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";

vi.mock("@/lib/supabase", () => {
  const mockRpc = vi.fn();
  return {
    supabase: {
      rpc: mockRpc,
    },
    __mockRpc: mockRpc,
  };
});

import { checkRateLimitServer, RateLimitError } from "@/lib/rate-limiter";
import { supabase } from "@/lib/supabase";

describe("checkRateLimitServer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resolve sem erro quando RPC retorna sucesso", async () => {
    (supabase.rpc as unknown as Mock).mockResolvedValue({ data: null, error: null });
    await expect(checkRateLimitServer("auth:login", "test@example.com")).resolves.not.toThrow();
  });

  it("lança RateLimitError quando RPC retorna código P0001", async () => {
    (supabase.rpc as unknown as Mock).mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Rate limit atingido" },
    });
    await expect(checkRateLimitServer("auth:login", "a@b.com")).rejects.toBeInstanceOf(RateLimitError);
  });

  it("não lança para bucket sem configuração server-side", async () => {
    await expect(checkRateLimitServer("export", "a@b.com")).resolves.not.toThrow();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("não lança (falha silenciosa) para erro de infraestrutura", async () => {
    (supabase.rpc as unknown as Mock).mockResolvedValue({
      data: null,
      error: { code: "42P01", message: "relation does not exist" },
    });
    await expect(checkRateLimitServer("auth:login", "a@b.com")).resolves.not.toThrow();
  });

  it("normaliza email para lowercase no chave", async () => {
    (supabase.rpc as unknown as Mock).mockResolvedValue({ data: null, error: null });
    await checkRateLimitServer("auth:login", "USER@EMAIL.COM");
    expect(supabase.rpc).toHaveBeenCalledWith("natus_check_auth_rate_limit", expect.objectContaining({
      p_chave: "auth:login:user@email.com",
    }));
  });
});
