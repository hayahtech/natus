import { describe, it, expect, beforeEach } from "vitest";
import { useTransacaoStore, type Transacao } from "@/stores/transacaoStore";

const mockTx: Transacao = {
  id: "1",
  data: "2026-04-25",
  descricao: "Salário",
  categoria: "Salário",
  conta: "Nubank CC",
  tipo: "receita",
  valor: 8500,
  status: "confirmada",
};

const mockDespesa: Transacao = {
  id: "2",
  data: "2026-04-24",
  descricao: "iFood",
  categoria: "Alimentação",
  conta: "Nubank CC",
  tipo: "despesa",
  valor: 68.90,
  status: "confirmada",
};

// Helpers diretos — Zustand é síncrono fora de componentes React
const store = () => useTransacaoStore.getState();

describe("useTransacaoStore", () => {
  beforeEach(() => {
    store().setTransacoes([]);
    store().resetFiltros();
  });

  it("inicializa com arrays vazios e totais zerados", () => {
    expect(store().transacoes).toHaveLength(0);
    expect(store().totalReceitas).toBe(0);
    expect(store().totalDespesas).toBe(0);
    expect(store().saldo).toBe(0);
  });

  it("setTransacoes calcula totais corretamente", () => {
    store().setTransacoes([mockTx, mockDespesa]);
    expect(store().totalReceitas).toBe(8500);
    expect(store().totalDespesas).toBeCloseTo(68.90);
    expect(store().saldo).toBeCloseTo(8500 - 68.90);
  });

  it("addTransacao incrementa os totais", () => {
    store().addTransacao(mockTx);
    expect(store().totalReceitas).toBe(8500);
    expect(store().transacoes).toHaveLength(1);
  });

  it("removeTransacao recalcula os totais", () => {
    store().setTransacoes([mockTx, mockDespesa]);
    store().removeTransacao("1");
    expect(store().totalReceitas).toBe(0);
    expect(store().transacoes).toHaveLength(1);
  });

  it("updateTransacao atualiza o item correto", () => {
    store().setTransacoes([mockTx]);
    store().updateTransacao("1", { descricao: "Salário Abril" });
    expect(store().transacoes[0].descricao).toBe("Salário Abril");
  });

  it("setFiltros atualiza apenas os campos informados", () => {
    store().setFiltros({ tipo: "despesa" });
    expect(store().filtros.tipo).toBe("despesa");
    expect(store().filtros.busca).toBe(""); // não alterado
  });

  it("transacoesFiltradas filtra por tipo", () => {
    store().setTransacoes([mockTx, mockDespesa]);
    store().setFiltros({ tipo: "receita" });
    const filtradas = store().transacoesFiltradas();
    expect(filtradas).toHaveLength(1);
    expect(filtradas[0].tipo).toBe("receita");
  });

  it("transacoesFiltradas filtra por busca de texto", () => {
    store().setTransacoes([mockTx, mockDespesa]);
    store().setFiltros({ busca: "ifood" });
    const filtradas = store().transacoesFiltradas();
    expect(filtradas).toHaveLength(1);
    expect(filtradas[0].descricao).toBe("iFood");
  });

  it("resetFiltros restaura filtros ao estado inicial", () => {
    store().setFiltros({ tipo: "despesa", busca: "teste" });
    store().resetFiltros();
    expect(store().filtros.tipo).toBe("todas");
    expect(store().filtros.busca).toBe("");
  });
});
