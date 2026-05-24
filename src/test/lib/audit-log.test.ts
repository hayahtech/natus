import { describe, it, expect, vi, beforeEach } from "vitest";

const mockLimit = vi.fn();
vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          limit: mockLimit,
        })),
      })),
    })),
  },
}));

import {
  formatarOperacao,
  formatarTabela,
  buscarAuditLog,
  OPERACAO_LABELS,
  TABELA_LABELS,
} from "@/lib/audit-log";

describe("audit-log helpers", () => {
  it("formata operação INSERT como 'Criação'", () => {
    expect(formatarOperacao("INSERT")).toBe("Criação");
  });

  it("formata operação UPDATE como 'Edição'", () => {
    expect(formatarOperacao("UPDATE")).toBe("Edição");
  });

  it("formata operação DELETE como 'Exclusão'", () => {
    expect(formatarOperacao("DELETE")).toBe("Exclusão");
  });

  it("formata tabela public.natus_transacoes como 'Transação'", () => {
    expect(formatarTabela("public.natus_transacoes")).toBe("Transação");
  });

  it("formata tabela public.natus_contas como 'Conta'", () => {
    expect(formatarTabela("public.natus_contas")).toBe("Conta");
  });

  it("formata tabela public.natus_metas_financeiras como 'Meta'", () => {
    expect(formatarTabela("public.natus_metas_financeiras")).toBe("Meta");
  });

  it("OPERACAO_LABELS cobre INSERT UPDATE DELETE", () => {
    expect(Object.keys(OPERACAO_LABELS)).toEqual(
      expect.arrayContaining(["INSERT", "UPDATE", "DELETE"])
    );
  });

  it("TABELA_LABELS cobre as 4 tabelas principais", () => {
    expect(Object.keys(TABELA_LABELS)).toEqual(
      expect.arrayContaining([
        "public.natus_transacoes",
        "public.natus_contas",
        "public.natus_metas_financeiras",
        "public.natus_aportes_meta",
      ])
    );
  });
});

describe("buscarAuditLog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("retorna dados quando query tem sucesso", async () => {
    const mockData = [
      {
        id: 1,
        user_id: "u1",
        tabela: "public.natus_transacoes",
        operacao: "INSERT",
        registro_id: null,
        dados_antes: null,
        dados_depois: { valor: 100 },
        criado_em: new Date().toISOString(),
      },
    ];
    mockLimit.mockResolvedValue({ data: mockData, error: null });
    const result = await buscarAuditLog(10);
    expect(result.error).toBeNull();
    expect(result.data).toHaveLength(1);
    expect(result.data[0].tabela).toBe("public.natus_transacoes");
  });

  it("retorna error string quando query falha", async () => {
    mockLimit.mockResolvedValue({
      data: null,
      error: { message: "Permissão negada" },
    });
    const result = await buscarAuditLog();
    expect(result.data).toEqual([]);
    expect(result.error).toBe("Permissão negada");
  });

  it("fallback de formatarTabela para tabela desconhecida retorna o próprio nome", () => {
    expect(formatarTabela("public.outra_tabela")).toBe("public.outra_tabela");
  });
});
