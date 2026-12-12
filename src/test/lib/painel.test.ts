import { describe, it, expect } from "vitest";
import { anoMes, evolucaoMensal, mediaMensal, hojeLocal, porCategoria, receitasPorCategoria, resumoDoMes, serieMensal, situacaoDoOrcamento, ultimosMeses, variacaoPct } from "@/lib/painel";
import type { Transacao } from "@/types/financeiro";

let seq = 0;
const tx = (data: string, tipo: Transacao["tipo"], valor: number, categoria = "Outros"): Transacao => ({
  id: String(++seq), data, descricao: "x", categoria, conta: "c", tipo, valor, status: "confirmada",
});

const HOJE = new Date(2026, 9, 31); // 31/10/2026

const txs = [
  tx("2026-10-05", "receita", 8000, "Salário"),
  tx("2026-10-10", "despesa", 2000, "Moradia"),
  tx("2026-10-12", "despesa", 500, "Alimentação"),
  tx("2026-10-15", "transferencia", 1000, "Transferência"),
  tx("2026-09-05", "receita", 7000, "Salário"),
  tx("2026-09-20", "despesa", 3000, "Moradia"),
  tx("2026-01-10", "receita", 300, "Investimentos"),
  tx("2025-12-10", "receita", 999, "Investimentos"),
];

describe("painel", () => {
  it("resumo do mês ignora transferência e calcula poupança", () => {
    expect(resumoDoMes(txs, "2026-10")).toEqual({ receitas: 8000, despesas: 2500, saldo: 5500, poupancaPct: 68.75 });
  });

  it("poupança é null sem receita no mês", () => {
    expect(resumoDoMes(txs, "2026-03").poupancaPct).toBeNull();
  });

  it("últimos meses atravessa a virada do ano", () => {
    expect(ultimosMeses(new Date(2026, 1, 15), 3)).toEqual(["2025-12", "2026-01", "2026-02"]);
  });

  it("evolução tem n pontos em ordem cronológica", () => {
    const ev = evolucaoMensal(txs, HOJE, 6);
    expect(ev).toHaveLength(6);
    expect(ev[5]).toMatchObject({ receitas: 8000, despesas: 2500 });
    expect(ev[4]).toMatchObject({ receitas: 7000, despesas: 3000 });
  });

  it("despesas por categoria em ordem decrescente", () => {
    expect(porCategoria(txs, "2026-10", "despesa")).toEqual([
      { name: "Moradia", value: 2000 },
      { name: "Alimentação", value: 500 },
    ]);
  });

  it("agrupa o excedente em 'Outros'", () => {
    const muitas = ["A", "B", "C", "D"].map((c, i) => tx("2026-10-01", "despesa", 10 - i, c));
    expect(porCategoria(muitas, "2026-10", "despesa", 2)).toEqual([
      { name: "A", value: 10 },
      { name: "B", value: 9 },
      { name: "Outros", value: 15 },
    ]);
  });

  it("receitas por categoria: mês e ano corrente, sem anos anteriores", () => {
    expect(receitasPorCategoria(txs, HOJE)).toEqual([
      { categoria: "Salário", mesAtual: 8000, acumuladoAno: 15000 },
      { categoria: "Investimentos", mesAtual: 0, acumuladoAno: 300 },
    ]);
  });

  it("série mensal e variação", () => {
    expect(serieMensal(txs, HOJE, "despesa", 2)).toEqual([3000, 2500]);
    expect(variacaoPct(2500, 3000)).toBeCloseTo(-16.67, 1);
    expect(variacaoPct(10, 0)).toBeNull();
  });
});

describe("datas no fuso local", () => {
  it("31/10 às 22h continua sendo outubro (toISOString daria novembro em UTC-3)", () => {
    const noite = new Date(2026, 9, 31, 22, 30);
    expect(anoMes(noite)).toBe("2026-10");
    expect(hojeLocal(noite)).toBe("2026-10-31");
  });
});

describe("mediaMensal", () => {
  it("ignora o mês corrente, que está pela metade", () => {
    const t = [tx("2026-08-05", "receita", 9000), tx("2026-09-05", "receita", 9000), tx("2026-09-06", "despesa", 4000),
      tx("2026-10-01", "despesa", 100)];
    expect(mediaMensal(t, HOJE)).toMatchObject({ receitas: 9000, despesas: 2000, temDado: true });
  });
  it("só divide pelos meses fechados que têm lançamento", () => {
    const t = [tx("2026-09-05", "receita", 6000), tx("2026-09-10", "despesa", 3000)];
    expect(mediaMensal(t, HOJE)).toMatchObject({ receitas: 6000, despesas: 3000 });
  });
  it("sem mês fechado com dado, usa o mês corrente", () => {
    const t = [tx("2026-10-05", "receita", 5000)];
    expect(mediaMensal(t, HOJE)).toMatchObject({ receitas: 5000, despesas: 0, temDado: true });
  });
  it("sem lançamento nenhum, zera e marca sem dado", () => {
    expect(mediaMensal([], HOJE)).toEqual({ receitas: 0, despesas: 0, temDado: false });
  });
});

describe("situacaoDoOrcamento", () => {
  it("abaixo do orçado: % usado do orçamento", () => {
    expect(situacaoDoOrcamento(100000, 75000)).toEqual({ situacao: "dentro", pct: 75 });
  });

  it("no limite exato conta como dentro, com 100%", () => {
    expect(situacaoDoOrcamento(100000, 100000)).toEqual({ situacao: "dentro", pct: 100 });
  });

  it("acima do orçado: % gasto além do orçamento", () => {
    expect(situacaoDoOrcamento(100000, 112000)).toEqual({ situacao: "acima", pct: 12 });
  });

  it("sem orçamento definido não há comparação", () => {
    expect(situacaoDoOrcamento(0, 5000)).toBeNull();
    expect(situacaoDoOrcamento(-1, 5000)).toBeNull();
    expect(situacaoDoOrcamento(Number.NaN, 5000)).toBeNull();
  });
});
