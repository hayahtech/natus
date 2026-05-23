import { describe, expect, it } from "vitest";
import { calcularResumoIRPF, detalheMensalIRPF } from "@/lib/irpf";
import type { Transacao } from "@/stores/transacaoStore";

function tx(over: Partial<Transacao>): Transacao {
  return {
    id: Math.random().toString(),
    data: "2025-01-15",
    descricao: "",
    categoria: "Outros",
    conta: "Nubank CC",
    tipo: "despesa",
    valor: 0,
    status: "confirmada",
    ...over,
  };
}

describe("calcularResumoIRPF", () => {
  it("soma rendimentos tributáveis (Salário + Freelance)", () => {
    const txs: Transacao[] = [
      tx({ tipo: "receita", categoria: "Salário", valor: 5000, data: "2025-02-05" }),
      tx({ tipo: "receita", categoria: "Freelance", valor: 1500, data: "2025-03-10" }),
      tx({ tipo: "receita", categoria: "Salário", valor: 5000, data: "2024-12-05" }),
    ];
    const r = calcularResumoIRPF(txs, 2025);
    expect(r.rendimentosTributaveis).toBe(6500);
  });

  it("soma rendimentos isentos (Investimentos)", () => {
    const txs: Transacao[] = [
      tx({ tipo: "receita", categoria: "Investimentos", valor: 800, data: "2025-06-01" }),
      tx({ tipo: "receita", categoria: "Investimentos", valor: 200, data: "2025-06-15" }),
    ];
    expect(calcularResumoIRPF(txs, 2025).rendimentosIsentos).toBe(1000);
  });

  it("detecta doações em despesas 'Outros' por descrição", () => {
    const txs: Transacao[] = [
      tx({ tipo: "despesa", categoria: "Outros", descricao: "Doação ONG", valor: 200, data: "2025-04-10" }),
      tx({ tipo: "despesa", categoria: "Outros", descricao: "Compra qualquer", valor: 100, data: "2025-04-11" }),
    ];
    expect(calcularResumoIRPF(txs, 2025).doacoes).toBe(200);
  });

  it("agrega pagamentos dedutíveis por categoria (Saúde, Educação)", () => {
    const txs: Transacao[] = [
      tx({ tipo: "despesa", categoria: "Saúde", valor: 300, data: "2025-01-15" }),
      tx({ tipo: "despesa", categoria: "Saúde", valor: 200, data: "2025-02-15" }),
      tx({ tipo: "despesa", categoria: "Educação", valor: 1000, data: "2025-03-15" }),
    ];
    const r = calcularResumoIRPF(txs, 2025);
    expect(r.totalPagamentosDedutiveis).toBe(1500);
    expect(r.pagamentosDedutiveis).toEqual([
      { categoria: "Educação", total: 1000 },
      { categoria: "Saúde", total: 500 },
    ]);
  });

  it("baseCalculo = tributáveis - dedutíveis (mínimo 0)", () => {
    const txs: Transacao[] = [
      tx({ tipo: "receita", categoria: "Salário", valor: 60000, data: "2025-12-01" }),
      tx({ tipo: "despesa", categoria: "Saúde", valor: 4000, data: "2025-05-01" }),
    ];
    expect(calcularResumoIRPF(txs, 2025).baseCalculo).toBe(56000);
  });

  it("baseCalculo nunca fica negativa", () => {
    const txs: Transacao[] = [
      tx({ tipo: "receita", categoria: "Salário", valor: 1000, data: "2025-12-01" }),
      tx({ tipo: "despesa", categoria: "Saúde", valor: 9000, data: "2025-05-01" }),
    ];
    expect(calcularResumoIRPF(txs, 2025).baseCalculo).toBe(0);
  });

  it("ignora transações de outro ano-base", () => {
    const txs: Transacao[] = [
      tx({ tipo: "receita", categoria: "Salário", valor: 5000, data: "2024-12-15" }),
      tx({ tipo: "receita", categoria: "Salário", valor: 5000, data: "2025-01-15" }),
    ];
    expect(calcularResumoIRPF(txs, 2025).rendimentosTributaveis).toBe(5000);
  });

  it("ignora transações pendentes", () => {
    const txs: Transacao[] = [
      tx({ tipo: "receita", categoria: "Salário", valor: 5000, status: "pendente", data: "2025-02-01" }),
      tx({ tipo: "receita", categoria: "Salário", valor: 3000, status: "confirmada", data: "2025-02-01" }),
    ];
    expect(calcularResumoIRPF(txs, 2025).rendimentosTributaveis).toBe(3000);
  });
});

describe("detalheMensalIRPF", () => {
  it("retorna 12 meses, cada um com 0 quando não há dados", () => {
    expect(detalheMensalIRPF([], 2025)).toHaveLength(12);
    expect(detalheMensalIRPF([], 2025).every((l) => l.rendimentos === 0 && l.pagamentosDedutiveis === 0)).toBe(true);
  });

  it("distribui rendimentos e pagamentos no mês correto", () => {
    const txs: Transacao[] = [
      tx({ tipo: "receita", categoria: "Salário", valor: 5000, data: "2025-03-15" }),
      tx({ tipo: "despesa", categoria: "Saúde", valor: 500, data: "2025-03-20" }),
      tx({ tipo: "despesa", categoria: "Educação", valor: 800, data: "2025-09-01" }),
    ];
    const linhas = detalheMensalIRPF(txs, 2025);
    expect(linhas[2].rendimentos).toBe(5000);
    expect(linhas[2].pagamentosDedutiveis).toBe(500);
    expect(linhas[8].pagamentosDedutiveis).toBe(800);
  });
});
