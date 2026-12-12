import { renderHook, act } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, type Mock } from "vitest";
import React from "react";

vi.mock("@/lib/supabase", () => {
  const mockRpc = vi.fn();
  return {
    supabase: {
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
        onAuthStateChange: vi.fn().mockReturnValue({
          data: { subscription: { unsubscribe: vi.fn() } },
        }),
        signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
        signUp: vi.fn().mockResolvedValue({ error: null }),
        signInWithOtp: vi.fn().mockResolvedValue({ error: null }),
      },
      rpc: mockRpc,
    },
    mockRpc,
  };
});

import { supabase } from "@/lib/supabase";
import { AuthProvider, useAuth } from "@/hooks/useAuth";

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(AuthProvider, null, children);

describe("useAuth + rate limit server-side", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (supabase.rpc as unknown as Mock).mockResolvedValue({ data: null, error: null });
  });

  it("chama natus_check_auth_rate_limit antes do signInWithPassword", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await result.current.signInWithEmail("a@b.com", "senha123");
    });
    expect(supabase.rpc).toHaveBeenCalledWith(
      "natus_check_auth_rate_limit",
      expect.objectContaining({ p_chave: "auth:login:a@b.com" })
    );
    expect(supabase.auth.signInWithPassword).toHaveBeenCalled();
  });

  it("bloqueia login se rate limit server-side atingido, sem chamar signInWithPassword", async () => {
    (supabase.rpc as unknown as Mock).mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Rate limit atingido" },
    });
    const { result } = renderHook(() => useAuth(), { wrapper });
    let resp: { error: Error | null };
    await act(async () => {
      resp = await result.current.signInWithEmail("a@b.com", "senha");
    });
    expect(resp!.error).not.toBeNull();
    expect(resp!.error?.message).toContain("Muitas ações");
    expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("chama natus_check_auth_rate_limit para signup", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await result.current.signUpWithEmail("novo@b.com", "senha123");
    });
    expect(supabase.rpc).toHaveBeenCalledWith(
      "natus_check_auth_rate_limit",
      expect.objectContaining({ p_chave: "auth:signup:novo@b.com" })
    );
  });

  it("chama natus_check_auth_rate_limit para magic link", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await result.current.signInWithMagicLink("magic@b.com");
    });
    expect(supabase.rpc).toHaveBeenCalledWith(
      "natus_check_auth_rate_limit",
      expect.objectContaining({ p_chave: "auth:magiclink:magic@b.com" })
    );
  });
});
