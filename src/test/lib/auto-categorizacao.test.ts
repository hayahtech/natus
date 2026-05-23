import { describe, expect, it } from "vitest";
import {
  aplicarLote,
  casaRegra,
  categorizarTransacao,
  type RegraCategoria,
} from "@/lib/auto-categorizacao";
import type { Transacao } from "@/stores/transacaoStore";

function makeRegra(over: Partial<RegraCategoria> = {}): RegraCategoria {
  return {
    id: "r1",
    criadoEm: "2026-01-01",
    acertos: 0,
    nome: "iFood",
    campo: "descricao",
    operador: "contém",
    padrao: "ifood",
    caseSensitive: false,
    categoriaDestino: "Alimentação",
    prioridade: 50,
    ativa: true,
    ...over,
  };
}

function makeTx(over: Partial<Transacao> = {}): Transacao {
  return {
    id: "t1",
    data: "2026-05-01",
    descricao: "iFood pedido",
    categoria: "Outros",
    conta: "Nubank CC",
    tipo: "despesa",
    valor: 50,
    status: "confirmada",
    ...over,
  };
}

describe("auto-categorizacao - casaRegra", () => {
  it("contém - case insensitive por padrão", () => {
    expect(casaRegra({ descricao: "Compra iFood", conta: "" }, makeRegra())).toBe(true);
  });

  it("contém - respeita caseSensitive", () => {
    const r = makeRegra({ padrao: "iFood", caseSensitive: true });
    expect(casaRegra({ descricao: "Compra ifood", conta: "" }, r)).toBe(false);
    expect(casaRegra({ descricao: "Compra iFood", conta: "" }, r)).toBe(true);
  });

  it("começa com", () => {
    const r = makeRegra({ operador: "começa com", padrao: "uber" });
    expect(casaRegra({ descricao: "Uber viagem", conta: "" }, r)).toBe(true);
    expect(casaRegra({ descricao: "Compra Uber", conta: "" }, r)).toBe(false);
  });

  it("termina com", () => {
    const r = makeRegra({ operador: "termina com", padrao: "mensal" });
    expect(casaRegra({ descricao: "Pagamento Mensal", conta: "" }, r)).toBe(true);
  });

  it("igual a", () => {
    const r = makeRegra({ operador: "igual a", padrao: "salário" });
    expect(casaRegra({ descricao: "Salário", conta: "" }, r)).toBe(true);
    expect(casaRegra({ descricao: "Salário maio", conta: "" }, r)).toBe(false);
  });

  it("regex válido casa", () => {
    const r = makeRegra({ operador: "regex", padrao: "^uber|99" });
    expect(casaRegra({ descricao: "Uber 5km", conta: "" }, r)).toBe(true);
    expect(casaRegra({ descricao: "Corrida 99", conta: "" }, r)).toBe(true);
  });

  it("regex inválido retorna false sem crash", () => {
    const r = makeRegra({ operador: "regex", padrao: "[abc" });
    expect(casaRegra({ descricao: "qualquer", conta: "" }, r)).toBe(false);
  });

  it("regra inativa nunca casa", () => {
    const r = makeRegra({ ativa: false });
    expect(casaRegra({ descricao: "iFood", conta: "" }, r)).toBe(false);
  });

  it("campo conta", () => {
    const r = makeRegra({ campo: "conta", padrao: "nubank" });
    expect(casaRegra({ descricao: "qualquer", conta: "Nubank CC" }, r)).toBe(true);
  });
});

describe("auto-categorizacao - categorizarTransacao", () => {
  it("retorna null quando nenhuma regra casa", () => {
    const r = makeRegra({ padrao: "spotify" });
    expect(categorizarTransacao({ descricao: "iFood", conta: "" }, [r])).toBeNull();
  });

  it("respeita prioridade - maior vence", () => {
    const regras = [
      makeRegra({ id: "low", padrao: "ifood", categoriaDestino: "Outros", prioridade: 10 }),
      makeRegra({ id: "high", padrao: "ifood", categoriaDestino: "Alimentação", prioridade: 90 }),
    ];
    const r = categorizarTransacao({ descricao: "ifood", conta: "" }, regras);
    expect(r?.categoria).toBe("Alimentação");
    expect(r?.regraId).toBe("high");
  });
});

describe("auto-categorizacao - aplicarLote", () => {
  it("só sugere quando categoria diverge", () => {
    const regras = [makeRegra({ categoriaDestino: "Alimentação" })];
    const txs = [
      makeTx({ id: "a", descricao: "iFood", categoria: "Outros" }),
      makeTx({ id: "b", descricao: "iFood", categoria: "Alimentação" }),
    ];
    const sugs = aplicarLote(txs, regras);
    expect(sugs).toHaveLength(1);
    expect(sugs[0].id).toBe("a");
    expect(sugs[0].categoriaSugerida).toBe("Alimentação");
  });

  it("ignora transações sem regra correspondente", () => {
    const regras = [makeRegra({ padrao: "spotify" })];
    const txs = [makeTx({ id: "a", descricao: "iFood" })];
    expect(aplicarLote(txs, regras)).toHaveLength(0);
  });
});
