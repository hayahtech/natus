import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi, describe, it, expect, beforeEach } from "vitest";
import type { ReactNode } from "react";

const insert = vi.fn();
const rpc = vi.fn();

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: "user-1" } } })) },
    from: vi.fn(() => ({
      insert: (rows: unknown[]) => {
        insert(rows);
        return { select: () => ({ single: async () => ({ data: { id: "ap-1", data: "2026-10-31", valor: 100, instrumento: "", observacao: null }, error: null }) }) };
      },
    })),
    rpc: (...args: unknown[]) => rpc(...args),
  },
}));
vi.mock("@/lib/rate-limiter", () => ({ checkRateLimit: vi.fn() }));

import { useAddAporte } from "@/hooks/useMetas";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe("useAddAporte", () => {
  beforeEach(() => vi.clearAllMocks());

  // Regressão: natus_aportes_meta.user_id é NOT NULL e não tem trigger que preencha
  it("envia user_id do usuário logado no insert do aporte", async () => {
    rpc.mockResolvedValue({ error: null });
    const { result } = renderHook(() => useAddAporte(), { wrapper });
    await result.current.mutateAsync({ metaId: "meta-1", aporte: { data: "2026-10-31", valor: 10000, instrumento: "" } });
    expect(insert).toHaveBeenCalledWith([expect.objectContaining({ user_id: "user-1", meta_id: "meta-1", valor: 100 })]);
    expect(rpc).toHaveBeenCalledWith("natus_incrementar_valor_meta", { p_meta_id: "meta-1", p_valor: 100 });
  });

  it("falha quando o RPC de incremento falha (não engole o erro)", async () => {
    rpc.mockResolvedValue({ error: { message: "sem permissão" } });
    const { result } = renderHook(() => useAddAporte(), { wrapper });
    await expect(
      result.current.mutateAsync({ metaId: "meta-1", aporte: { data: "2026-10-31", valor: 10000, instrumento: "" } }),
    ).rejects.toThrow("sem permissão");
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
