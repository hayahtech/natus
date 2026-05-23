import { beforeEach, describe, expect, it } from "vitest";
import { useContaStore, type Conta } from "@/stores/contaStore";

const makeConta = (over: Partial<Conta> = {}): Conta => ({
  id: "c1",
  banco: "Banco Teste",
  nome: "Conta Principal",
  tipo: "corrente",
  saldo: 1000,
  cor: "#000",
  letra: "T",
  ultimaSync: new Date().toISOString(),
  ativa: true,
  ...over,
});

describe("contaStore", () => {
  beforeEach(() => {
    useContaStore.setState({ contas: [], saldoTotal: 0, saldoVisivel: true });
  });

  it("setContas recalcula saldo total considerando apenas contas ativas", () => {
    useContaStore.getState().setContas([
      makeConta({ id: "a", saldo: 500, ativa: true }),
      makeConta({ id: "b", saldo: 300, ativa: false }),
      makeConta({ id: "c", saldo: 200, ativa: true }),
    ]);
    expect(useContaStore.getState().saldoTotal).toBe(700);
  });

  it("addConta acrescenta e recalcula saldo", () => {
    const { addConta } = useContaStore.getState();
    addConta(makeConta({ id: "a", saldo: 100 }));
    addConta(makeConta({ id: "b", saldo: 250 }));
    expect(useContaStore.getState().contas).toHaveLength(2);
    expect(useContaStore.getState().saldoTotal).toBe(350);
  });

  it("updateConta substitui saldo e recalcula total", () => {
    useContaStore.getState().setContas([makeConta({ id: "a", saldo: 100 })]);
    useContaStore.getState().updateConta("a", { saldo: 999 });
    expect(useContaStore.getState().saldoTotal).toBe(999);
  });

  it("removeConta tira a conta e ajusta total", () => {
    useContaStore.getState().setContas([
      makeConta({ id: "a", saldo: 100 }),
      makeConta({ id: "b", saldo: 100 }),
    ]);
    useContaStore.getState().removeConta("a");
    expect(useContaStore.getState().contas).toHaveLength(1);
    expect(useContaStore.getState().saldoTotal).toBe(100);
  });

  it("toggleVisibilidade alterna o flag", () => {
    expect(useContaStore.getState().saldoVisivel).toBe(true);
    useContaStore.getState().toggleVisibilidade();
    expect(useContaStore.getState().saldoVisivel).toBe(false);
    useContaStore.getState().toggleVisibilidade();
    expect(useContaStore.getState().saldoVisivel).toBe(true);
  });

  it("contasAtivas retorna apenas ativas", () => {
    useContaStore.getState().setContas([
      makeConta({ id: "a", ativa: true }),
      makeConta({ id: "b", ativa: false }),
    ]);
    expect(useContaStore.getState().contasAtivas()).toHaveLength(1);
  });

  it("saldoPorTipo agrega por tipo de conta", () => {
    useContaStore.getState().setContas([
      makeConta({ id: "a", tipo: "corrente", saldo: 500 }),
      makeConta({ id: "b", tipo: "corrente", saldo: 300 }),
      makeConta({ id: "c", tipo: "poupanca", saldo: 1000 }),
      makeConta({ id: "d", tipo: "investimento", saldo: 5000 }),
    ]);
    const por = useContaStore.getState().saldoPorTipo();
    expect(por.corrente).toBe(800);
    expect(por.poupanca).toBe(1000);
    expect(por.investimento).toBe(5000);
    expect(por.cartao).toBe(0);
  });

  it("contas inativas não somam para saldoPorTipo", () => {
    useContaStore.getState().setContas([
      makeConta({ id: "a", tipo: "corrente", saldo: 500, ativa: false }),
      makeConta({ id: "b", tipo: "corrente", saldo: 300, ativa: true }),
    ]);
    expect(useContaStore.getState().saldoPorTipo().corrente).toBe(300);
  });
});
