import { describe, expect, it } from "vitest";
import {
  arredondar, centavosParaCampo, centavosParaReais, dividir, lerCentavos,
  lerCentavosOuZero, porcentagemDe, reaisParaCentavos, somar,
} from "@/lib/dinheiro";

describe("lerCentavos", () => {
  it.each([
    ["1.234,56", 123456],
    ["1234,56", 123456],
    ["1234.56", 123456],
    ["1,234.56", 123456],
    ["R$ 1.234,56", 123456],
    ["12", 1200],
    ["12,5", 1250],
    ["0,01", 1],
    ["1.234", 123400],
    ["1.234.567", 123456700],
    ["1.5", 150],
    ["-12,50", -1250],
    ["12,50-", -1250],
    ["(12,50)", -1250],
    ["+7,00", 700],
    [",5", 50],
  ])("lê %s como %i centavos", (texto, esperado) => {
    expect(lerCentavos(texto)).toBe(esperado);
  });

  it("arredonda a terceira casa sem passar por float", () => {
    expect(lerCentavos("0,005")).toBe(1);
    expect(lerCentavos("0,004")).toBe(0);
    expect(lerCentavos("1,005")).toBe(101); // 1.005 * 100 em float daria 100.49999
    expect(lerCentavos("19,999")).toBe(2000);
  });

  it.each([["", null], ["abc", null], ["12,3,4.5.6x", null], [null, null], [undefined, null], ["R$", null]])(
    "devolve null para %s",
    (texto, esperado) => {
      expect(lerCentavos(texto as string | null | undefined)).toBe(esperado);
    },
  );

  it("lerCentavosOuZero devolve 0 no lugar de null", () => {
    expect(lerCentavosOuZero("")).toBe(0);
    expect(lerCentavosOuZero("3,10")).toBe(310);
  });
});

describe("conversão com o banco (reais numeric)", () => {
  it("reais → centavos sem erro de ponto flutuante", () => {
    expect(reaisParaCentavos(0.1 + 0.2)).toBe(30);
    expect(reaisParaCentavos(19.99)).toBe(1999);
    expect(reaisParaCentavos("1234.56")).toBe(123456);
    expect(reaisParaCentavos(null)).toBe(0);
    expect(reaisParaCentavos(-4.35)).toBe(-435);
  });

  it("centavos → reais com duas casas", () => {
    expect(centavosParaReais(123456)).toBe(1234.56);
    expect(centavosParaReais(1)).toBe(0.01);
    expect(centavosParaReais(-435)).toBe(-4.35);
  });

  it("ida e volta preserva o valor", () => {
    for (const c of [0, 1, 99, 100, 101, 1999, 123456, 99999999]) {
      expect(reaisParaCentavos(centavosParaReais(c))).toBe(c);
    }
  });
});

describe("operações", () => {
  it("somar não acumula erro", () => {
    expect(somar([10, 20])).toBe(30);
    expect(somar(Array.from({ length: 1000 }, () => 1))).toBe(1000);
  });

  it("arredondar leva meio centavo para longe do zero", () => {
    expect(arredondar(2.5)).toBe(3);
    expect(arredondar(-2.5)).toBe(-3);
    expect(arredondar(2.4)).toBe(2);
    expect(arredondar(Number.NaN)).toBe(0);
  });

  it("porcentagemDe devolve centavo inteiro", () => {
    expect(porcentagemDe(10000, 15)).toBe(1500);
    expect(porcentagemDe(999, 33.33)).toBe(333);
  });

  it("dividir reparte sem perder nem criar centavo", () => {
    expect(dividir(1000, 3)).toEqual([334, 333, 333]);
    expect(somar(dividir(1000, 3))).toBe(1000);
    expect(somar(dividir(-1000, 3))).toBe(-1000);
    expect(somar(dividir(100001, 7))).toBe(100001);
    expect(dividir(100, 0)).toEqual([]);
  });

  it("centavosParaCampo formata para o formulário", () => {
    expect(centavosParaCampo(123456)).toBe("1234,56");
    expect(centavosParaCampo(5)).toBe("0,05");
    expect(centavosParaCampo(0)).toBe("");
    expect(centavosParaCampo(-150)).toBe("-1,50");
    expect(lerCentavos(centavosParaCampo(987654))).toBe(987654);
  });
});
