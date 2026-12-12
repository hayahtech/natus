import { describe, it, expect } from "vitest";
import { CATEGORIA_ACERTO, acertoDoMes, montarAcerto } from "@/lib/acerto";
import { despesasPorCategoriaDoCasal } from "@/lib/pessoa";
import type { Transacao } from "@/types/financeiro";

const ana = { id: "ana", name: "Ana" };
const beto = { id: "beto", name: "Beto" };
const base = { m1: ana, m2: beto, conta: "Nubank", data: "2026-12-12" };

describe("montarAcerto", () => {
  it("o 1º pagou a mais: o 2º é quem paga o acerto", () => {
    const tx = montarAcerto({ ...base, totalDiff1: 12345 });
    expect(tx).toMatchObject({ tipo: "transferencia", valor: 12345, pessoaId: "beto", categoria: CATEGORIA_ACERTO, conta: "Nubank" });
    expect(tx?.descricao).toBe("Acerto da divisão: Beto para Ana");
  });

  it("o 1º pagou a menos: o 1º é quem paga, e o valor é positivo", () => {
    const tx = montarAcerto({ ...base, totalDiff1: -500 });
    expect(tx).toMatchObject({ valor: 500, pessoaId: "ana" });
    expect(tx?.descricao).toBe("Acerto da divisão: Ana para Beto");
  });

  it("sem diferença, ou valor que não é centavo inteiro, não gera lançamento", () => {
    expect(montarAcerto({ ...base, totalDiff1: 0 })).toBeNull();
    expect(montarAcerto({ ...base, totalDiff1: 10.5 })).toBeNull();
    expect(montarAcerto({ ...base, totalDiff1: Number.NaN })).toBeNull();
  });

  it("registrar o acerto não muda a divisão do mês (transferência não é despesa)", () => {
    const despesa = (pessoaId: string, valor: number): Transacao => ({
      id: pessoaId, data: "2026-12-03", descricao: "x", categoria: "Mercado", conta: "Nubank",
      tipo: "despesa", valor, status: "confirmada", pessoaId,
    });
    const antes = [despesa("ana", 10000), despesa("beto", 2000)];
    const acerto = { id: "a", ...montarAcerto({ ...base, totalDiff1: 4000 })! } as Transacao;
    expect(despesasPorCategoriaDoCasal([...antes, acerto], "ana", "beto", "2026-12"))
      .toEqual(despesasPorCategoriaDoCasal(antes, "ana", "beto", "2026-12"));
  });
});

describe("acertoDoMes", () => {
  const acerto = { id: "1", ...montarAcerto({ ...base, totalDiff1: 100 })! } as Transacao;
  const outra: Transacao = { ...acerto, id: "2", categoria: "Mercado", tipo: "despesa" };

  it("acha o acerto do mês certo", () => {
    expect(acertoDoMes([outra, acerto], "2026-12")?.id).toBe("1");
  });

  it("não confunde com outro mês nem com outra categoria", () => {
    expect(acertoDoMes([acerto], "2026-11")).toBeUndefined();
    expect(acertoDoMes([outra], "2026-12")).toBeUndefined();
  });
});
