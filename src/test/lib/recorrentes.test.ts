import { describe, expect, it } from "vitest";
import {
  gerarOcorrencias,
  proximaData,
  type TransacaoRecorrente,
} from "@/lib/recorrentes";

function makeRegra(over: Partial<TransacaoRecorrente> = {}): TransacaoRecorrente {
  return {
    id: "r1",
    criadoEm: "2026-01-01T00:00:00Z",
    descricao: "Netflix",
    valor: 55,
    tipo: "despesa",
    categoria: "Assinaturas",
    conta: "Nubank CC",
    status: "confirmada",
    frequencia: "mensal",
    dataInicio: "2026-01-15",
    ativa: true,
    ...over,
  };
}

describe("recorrentes - proximaData", () => {
  it("retorna a primeira data se cursor < início", () => {
    const r = makeRegra({ frequencia: "mensal", dataInicio: "2026-06-10" });
    const prox = proximaData(r, new Date("2026-01-01T00:00:00Z"));
    expect(prox?.toISOString().slice(0, 10)).toBe("2026-06-10");
  });

  it("avança 1 mês para frequência mensal", () => {
    const r = makeRegra({ frequencia: "mensal", dataInicio: "2026-01-15" });
    const prox = proximaData(r, new Date("2026-01-15T12:00:00Z"));
    expect(prox?.toISOString().slice(0, 10)).toBe("2026-02-15");
  });

  it("respeita diaDoMes ajustado", () => {
    const r = makeRegra({ frequencia: "mensal", dataInicio: "2026-01-31", diaDoMes: 31 });
    const prox = proximaData(r, new Date("2026-01-31T12:00:00Z"));
    // Fevereiro não tem dia 31, deve cair no último dia
    expect(prox?.getMonth()).toBe(1);
    expect(prox?.getDate()).toBeLessThanOrEqual(29);
  });

  it("retorna null se passou da dataFim", () => {
    const r = makeRegra({ frequencia: "mensal", dataInicio: "2026-01-15", dataFim: "2026-02-01" });
    const prox = proximaData(r, new Date("2026-02-15T12:00:00Z"));
    expect(prox).toBeNull();
  });

  it("semanal avança 7 dias", () => {
    const r = makeRegra({ frequencia: "semanal", dataInicio: "2026-01-05" });
    const prox = proximaData(r, new Date("2026-01-05T12:00:00Z"));
    expect(prox?.toISOString().slice(0, 10)).toBe("2026-01-12");
  });

  it("quinzenal avança 14 dias", () => {
    const r = makeRegra({ frequencia: "quinzenal", dataInicio: "2026-01-01" });
    const prox = proximaData(r, new Date("2026-01-01T12:00:00Z"));
    expect(prox?.toISOString().slice(0, 10)).toBe("2026-01-15");
  });

  it("anual avança 12 meses", () => {
    const r = makeRegra({ frequencia: "anual", dataInicio: "2026-03-10" });
    const prox = proximaData(r, new Date("2026-03-10T12:00:00Z"));
    expect(prox?.toISOString().slice(0, 10)).toBe("2027-03-10");
  });
});

describe("recorrentes - gerarOcorrencias", () => {
  it("não gera nada se regra inativa", () => {
    const r = makeRegra({ ativa: false });
    expect(gerarOcorrencias(r, new Date("2027-01-01"))).toHaveLength(0);
  });

  it("gera todas as ocorrências mensais até a data limite", () => {
    const r = makeRegra({ frequencia: "mensal", dataInicio: "2026-01-15" });
    const ocs = gerarOcorrencias(r, new Date("2026-04-20T12:00:00Z"));
    expect(ocs.length).toBe(4);
    expect(ocs[0].data).toBe("2026-01-15");
    expect(ocs[3].data).toBe("2026-04-15");
  });

  it("respeita ultimaGeracao e não duplica", () => {
    const r = makeRegra({
      frequencia: "mensal",
      dataInicio: "2026-01-15",
      ultimaGeracao: "2026-02-15",
    });
    const ocs = gerarOcorrencias(r, new Date("2026-04-20T12:00:00Z"));
    expect(ocs.map((o) => o.data)).toEqual(["2026-03-15", "2026-04-15"]);
  });

  it("respeita dataFim", () => {
    const r = makeRegra({
      frequencia: "mensal",
      dataInicio: "2026-01-15",
      dataFim: "2026-03-01",
    });
    const ocs = gerarOcorrencias(r, new Date("2027-01-01T12:00:00Z"));
    expect(ocs).toHaveLength(2);
    expect(ocs.at(-1)?.data).toBe("2026-02-15");
  });

  it("preserva os campos da regra no draft", () => {
    const r = makeRegra({ descricao: "Aluguel", valor: 1800, tipo: "despesa" });
    const ocs = gerarOcorrencias(r, new Date("2026-02-20T12:00:00Z"));
    expect(ocs[0]).toMatchObject({
      descricao: "Aluguel",
      valor: 1800,
      tipo: "despesa",
      categoria: "Assinaturas",
      status: "confirmada",
    });
  });
});

describe("carregarRegrasDoAparelho", () => {
  // Regressão: regra antiga guardada em reais não pode virar centavos sem conversão (R$ 55,90 → R$ 0,56).
  it("converte o valor antigo, em reais, para centavos", async () => {
    const { secureSetItem } = await import("@/lib/secure-storage");
    const { carregarRegrasDoAparelho, STORAGE_KEY } = await import("@/lib/recorrentes");
    await secureSetItem(STORAGE_KEY, JSON.stringify([{ id: "x", descricao: "Streaming", valor: 55.9 }, { id: "y", descricao: "Aluguel", valor: 1800 }]));
    const regras = await carregarRegrasDoAparelho();
    expect(regras.map((r) => r.valor)).toEqual([5590, 180000]);
  });
});
