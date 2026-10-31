import { describe, it, expect } from "vitest";
import { despesasPorCategoriaDoCasal, filtrarPorPessoa, pertenceAoFiltro, pessoaIdDoSelect, selectDoPessoaId } from "@/lib/pessoa";

const itens = [
  { id: "1", pessoaId: "renato" },
  { id: "2", pessoaId: "esposa" },
  { id: "3", pessoaId: null },
  { id: "4" },
];

describe("filtro de pessoa (modo casal)", () => {
  it("'todos' devolve tudo", () => {
    expect(filtrarPorPessoa(itens, "todos").map((i) => i.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("'casal' devolve só itens sem dono (null ou ausente)", () => {
    expect(filtrarPorPessoa(itens, "casal").map((i) => i.id)).toEqual(["3", "4"]);
  });

  it("id de pessoa devolve só os itens dela", () => {
    expect(filtrarPorPessoa(itens, "esposa").map((i) => i.id)).toEqual(["2"]);
    expect(pertenceAoFiltro(null, "renato")).toBe(false);
  });

  it("conversão do Select ida e volta", () => {
    expect(pessoaIdDoSelect("casal")).toBeNull();
    expect(pessoaIdDoSelect("abc")).toBe("abc");
    expect(selectDoPessoaId(null)).toBe("casal");
    expect(selectDoPessoaId(undefined)).toBe("casal");
    expect(selectDoPessoaId("abc")).toBe("abc");
  });
});

describe("despesasPorCategoriaDoCasal", () => {
  const txs = [
    { data: "2026-10-01", tipo: "despesa", categoria: "Moradia", valor: 2000, pessoaId: "a" },
    { data: "2026-10-02", tipo: "despesa", categoria: "Moradia", valor: 500, pessoaId: "b" },
    { data: "2026-10-03", tipo: "despesa", categoria: "Lazer", valor: 100, pessoaId: "b" },
    { data: "2026-10-04", tipo: "despesa", categoria: "Lazer", valor: 999, pessoaId: null },
    { data: "2026-10-05", tipo: "receita", categoria: "Salário", valor: 5000, pessoaId: "a" },
    { data: "2026-09-30", tipo: "despesa", categoria: "Moradia", valor: 777, pessoaId: "a" },
    { data: "2026-10-06", tipo: "despesa", categoria: "Saúde", valor: 50, pessoaId: "filho" },
  ];

  it("soma por categoria só despesas do mês das duas pessoas", () => {
    expect(despesasPorCategoriaDoCasal(txs, "a", "b", "2026-10")).toEqual([
      { category: "Moradia", member1: 2000, member2: 500 },
      { category: "Lazer", member1: 0, member2: 100 },
    ]);
  });
});
