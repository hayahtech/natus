/**
 * "Dono" de um item no modo casal.
 *  - "todos": tudo (visão da casa inteira)
 *  - "casal": só o que não tem dono individual (pessoaId null)
 *  - <id>:    só o que é daquela pessoa
 */
export type FiltroPessoa = "todos" | "casal" | string;

export const SEM_DONO = "casal";

export function pertenceAoFiltro(pessoaId: string | null | undefined, filtro: FiltroPessoa): boolean {
  if (filtro === "todos") return true;
  if (filtro === SEM_DONO) return !pessoaId;
  return pessoaId === filtro;
}

export function filtrarPorPessoa<T extends { pessoaId?: string | null }>(itens: T[], filtro: FiltroPessoa): T[] {
  if (filtro === "todos") return itens;
  return itens.filter((i) => pertenceAoFiltro(i.pessoaId, filtro));
}

/** Valor do <Select> do formulário → pessoaId salvo (o Select não aceita valor vazio). */
export function pessoaIdDoSelect(valor: string): string | null {
  return valor === SEM_DONO ? null : valor;
}

export function selectDoPessoaId(pessoaId: string | null | undefined): string {
  return pessoaId ?? SEM_DONO;
}

/**
 * Despesas do mês por categoria, separadas entre as duas pessoas que dividem as contas.
 * Base da aba "Divisão": quanto cada um efetivamente gastou (pessoaId = quem pagou).
 * Despesas sem dono (do casal) não entram, porque não dá para saber quem pagou.
 */
export function despesasPorCategoriaDoCasal(
  txs: { data: string; tipo: string; categoria: string; valor: number; pessoaId?: string | null }[],
  pessoa1: string,
  pessoa2: string,
  mes: string,
): { category: string; member1: number; member2: number }[] {
  const mapa = new Map<string, { member1: number; member2: number }>();
  for (const t of txs) {
    if (t.tipo !== "despesa" || !t.data.startsWith(mes)) continue;
    if (t.pessoaId !== pessoa1 && t.pessoaId !== pessoa2) continue;
    const linha = mapa.get(t.categoria) ?? { member1: 0, member2: 0 };
    if (t.pessoaId === pessoa1) linha.member1 += t.valor;
    else linha.member2 += t.valor;
    mapa.set(t.categoria, linha);
  }
  return [...mapa.entries()].map(([category, v]) => ({ category, ...v }));
}
