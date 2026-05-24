import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: [], error: null }),
  },
}));

import {
  formatarOperacao,
  formatarTabela,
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
