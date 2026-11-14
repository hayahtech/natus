import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi, describe, it, expect, beforeEach } from "vitest";
import type { ReactNode } from "react";
import type { Transacao } from "@/types/financeiro";

const insert = vi.fn();
const update = vi.fn();

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: "user-1" } } })) },
    from: vi.fn(() => ({
      insert: (rows: unknown[]) => insert(rows),
      update: (dados: unknown) => ({ in: (coluna: string, ids: string[]) => update(dados, coluna, ids) }),
    })),
  },
}));
vi.mock("@/lib/rate-limiter", () => ({ checkRateLimit: vi.fn() }));

import { useCreateTransacoesLote, useRecategorizarTransacoes } from "@/hooks/useTransacoes";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

function tx(i: number): Omit<Transacao, "id"> {
  return {
    data: "2026-11-03", descricao: `Lançamento ${i}`, categoria: "Outros", conta: "Nubank",
    tipo: "despesa", valor: 1999, status: "confirmada",
  };
}

describe("useCreateTransacoesLote", () => {
  beforeEach(() => vi.clearAllMocks());

  it("grava em fatias de 200, com user_id e valor convertido de centavos para reais", async () => {
    insert.mockResolvedValue({ error: null });
    const { result } = renderHook(() => useCreateTransacoesLote(), { wrapper });

    const gravadas = await result.current.mutateAsync(Array.from({ length: 450 }, (_, i) => tx(i)));

    expect(gravadas).toBe(450);
    expect(insert.mock.calls.map(([rows]) => (rows as unknown[]).length)).toEqual([200, 200, 50]);
    expect(insert.mock.calls[0][0][0]).toMatchObject({ user_id: "user-1", valor: 19.99, descricao: "Lançamento 0" });
  });

  it("lista vazia não chama o banco", async () => {
    const { result } = renderHook(() => useCreateTransacoesLote(), { wrapper });
    expect(await result.current.mutateAsync([])).toBe(0);
    expect(insert).not.toHaveBeenCalled();
  });

  // Regressão: a tela marcava a regra recorrente como gerada mesmo quando nada era gravado.
  it("erro no meio interrompe e diz quantos já tinham sido gravados", async () => {
    insert.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { message: "limite atingido" } });
    const { result } = renderHook(() => useCreateTransacoesLote(), { wrapper });

    await expect(result.current.mutateAsync(Array.from({ length: 450 }, (_, i) => tx(i)))).rejects.toThrow(
      "200 de 450 lançamentos foram gravados antes do erro: limite atingido",
    );
    expect(insert).toHaveBeenCalledTimes(2);
  });

  it("erro na primeira fatia devolve a mensagem do banco", async () => {
    insert.mockResolvedValue({ error: { message: "sem permissão" } });
    const { result } = renderHook(() => useCreateTransacoesLote(), { wrapper });
    await expect(result.current.mutateAsync([tx(1)])).rejects.toThrow("sem permissão");
  });
});

describe("useRecategorizarTransacoes", () => {
  beforeEach(() => vi.clearAllMocks());

  it("faz uma atualização por categoria, com todos os ids dela", async () => {
    update.mockResolvedValue({ error: null });
    const { result } = renderHook(() => useRecategorizarTransacoes(), { wrapper });

    const n = await result.current.mutateAsync([
      { id: "a", categoria: "Alimentação" },
      { id: "b", categoria: "Transporte" },
      { id: "c", categoria: "Alimentação" },
    ]);

    expect(n).toBe(3);
    expect(update).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledWith({ categoria: "Alimentação" }, "id", ["a", "c"]);
    expect(update).toHaveBeenCalledWith({ categoria: "Transporte" }, "id", ["b"]);
  });

  it("erro do banco sobe para a tela", async () => {
    update.mockResolvedValue({ error: { message: "falhou" } });
    const { result } = renderHook(() => useRecategorizarTransacoes(), { wrapper });
    await expect(result.current.mutateAsync([{ id: "a", categoria: "Lazer" }])).rejects.toThrow("falhou");
  });
});
