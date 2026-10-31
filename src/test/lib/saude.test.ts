import { describe, it, expect } from "vitest";
import { calcularSaude, mediasFechadas, nota, type EntradaSaude } from "@/lib/saude";
import type { Transacao } from "@/stores/transacaoStore";
import type { Conta } from "@/stores/contaStore";
import type { MetaFinanceira } from "@/stores/metaStore";

let seq = 0;
const tx = (data: string, tipo: Transacao["tipo"], valor: number): Transacao => ({
  id: String(++seq), data, descricao: "x", categoria: "Outros", conta: "c", tipo, valor, status: "confirmada",
});
const conta = (saldo: number, tipo: Conta["tipo"] = "corrente"): Conta => ({
  id: String(++seq), banco: "b", nome: "n", tipo, saldo, cor: "", letra: "", ultimaSync: "", ativa: true,
});
const meta = (p: Partial<MetaFinanceira>): MetaFinanceira => ({
  id: String(++seq), nome: "Viagem", emoji: "", categoria: "outro", valorAlvo: 1000, valorAtual: 0, dataAlvo: "2027-01-01",
  prioridade: "media", cor: "", instrumento: "", aportes: [], status: "em_andamento", aporteMensal: 0, ...p,
} as MetaFinanceira);

const HOJE = new Date(2026, 9, 31); // 31/10/2026
// Renda 10.000 e despesa 8.000 em jul, ago e set (meses fechados); outubro parcial.
const BASE = ["2026-07", "2026-08", "2026-09"].flatMap((m) => [tx(`${m}-05`, "receita", 10000), tx(`${m}-10`, "despesa", 8000)]);
const vazio = (p: Partial<EntradaSaude> = {}): EntradaSaude => ({
  hoje: HOJE, transacoes: [...BASE, tx("2026-10-05", "despesa", 100)], contas: [], dividas: [], investimentos: [], metas: [], seguros: [], ...p,
});
const area = (e: EntradaSaude, k: string) => calcularSaude(e).areas.find((a) => a.key === k)!;

describe("nota", () => {
  it("fica sempre entre 1 e 100", () => {
    expect(nota(-50)).toBe(1);
    expect(nota(0)).toBe(1);
    expect(nota(250)).toBe(100);
    expect(nota(42.4)).toBe(42);
  });
});

describe("mediasFechadas", () => {
  it("ignora o mês corrente, que está pela metade", () => {
    expect(mediasFechadas(vazio().transacoes, HOJE)).toMatchObject({ receitas: 10000, despesas: 8000 });
  });
  it("só divide pelos meses que têm lançamento", () => {
    const txs = [tx("2026-09-05", "receita", 6000), tx("2026-09-10", "despesa", 3000)];
    expect(mediasFechadas(txs, HOJE)).toMatchObject({ receitas: 6000, despesas: 3000 });
  });
});

describe("reserva", () => {
  it("6 meses de despesa em caixa = 100; zero = 1; 3 meses ≈ meio", () => {
    expect(area(vazio({ contas: [conta(48000)] }), "reserva").score).toBe(100);
    expect(area(vazio(), "reserva").score).toBe(1);
    expect(area(vazio({ contas: [conta(24000)] }), "reserva").score).toBe(51);
  });
  it("cartão e saldo negativo não contam como reserva", () => {
    expect(area(vazio({ contas: [conta(99999, "cartao"), conta(-5000)] }), "reserva").score).toBe(1);
  });
});

describe("dívidas", () => {
  it("sem dívida ativa = 100; dívida paga não conta", () => {
    expect(area(vazio({ dividas: [{ parcela: 5000, pago: true }] }), "divida").score).toBe(100);
  });
  it("50% da renda em parcelas = 1; 25% ≈ meio", () => {
    expect(area(vazio({ dividas: [{ parcela: 5000, pago: false }] }), "divida").score).toBe(1);
    expect(area(vazio({ dividas: [{ parcela: 2500, pago: false }] }), "divida").score).toBe(51);
  });
});

describe("poupança", () => {
  it("sobra de 20% = 100; gastar mais do que ganha = 1", () => {
    expect(area(vazio(), "poupanca").score).toBe(100);
    const negativo = ["2026-09"].flatMap((m) => [tx(`${m}-05`, "receita", 5000), tx(`${m}-10`, "despesa", 6000)]);
    expect(area(vazio({ transacoes: negativo }), "poupanca").score).toBe(1);
  });
});

describe("investimentos", () => {
  it("sem investimento = 1", () => {
    expect(area(vazio(), "investimento").score).toBe(1);
  });
  it("12 meses de despesa, 3 classes e aporte mensal = 100", () => {
    const inv = (classe: string) => ({ classe, current_value: 32000, aporte_monthly: 500, auto_aporte: false });
    expect(area(vazio({ investimentos: [inv("Renda Fixa"), inv("Ações"), inv("FII")] }), "investimento").score).toBe(100);
  });
  it("uma classe só, sem aporte, 6 meses = 30", () => {
    const inv = { classe: "Renda Fixa", current_value: 48000, aporte_monthly: 0, auto_aporte: false };
    expect(area(vazio({ investimentos: [inv] }), "investimento").score).toBe(30);
  });
});

describe("planejamento", () => {
  it("4 critérios de 25 pontos", () => {
    expect(area(vazio({ transacoes: [] }), "planejamento").score).toBe(1);
    const metas = [meta({ aporteMensal: 300 }), meta({ nome: "Aposentadoria" })];
    // jul-set fechados + outubro: lança nos 3 últimos meses (ago, set, out)
    expect(area(vazio({ metas }), "planejamento").score).toBe(100);
  });
});

describe("proteção", () => {
  it("saúde + vida + bens, todos vigentes = 100", () => {
    const seguros = ["saude", "vida", "veiculo"].map((type) => ({ type, endDate: "2027-01-01" }));
    expect(area(vazio({ seguros }), "protecao").score).toBe(100);
  });
  it("apólice vencida não cobre e tira o bônus de em dia", () => {
    const seguros = [{ type: "saude", endDate: "2027-01-01" }, { type: "vida", endDate: "2026-01-01" }];
    expect(area(vazio({ seguros }), "protecao").score).toBe(40);
  });
});

describe("total", () => {
  it("área sem dado sai da média e o peso é redistribuído", () => {
    const r = calcularSaude(vazio({ transacoes: [] }));
    expect(r.areas.find((a) => a.key === "reserva")!.score).toBeNull();
    expect(r.areas.find((a) => a.key === "poupanca")!.score).toBeNull();
    // restam dívida 100 (20), investimento 1 (20), planejamento 1 (10), proteção 1 (10) → (2000+20+10+10)/60 = 34
    expect(r.total).toBe(34);
  });
});
