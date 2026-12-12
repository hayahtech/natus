import type { Transacao } from "@/types/financeiro";
import { arredondar } from "@/lib/dinheiro";

/** "AAAA-MM" de uma data local. */
export function anoMes(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Os últimos `n` meses terminando em `hoje`, do mais antigo ao mais recente. */
export function ultimosMeses(hoje: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => anoMes(new Date(hoje.getFullYear(), hoje.getMonth() - (n - 1 - i), 1)));
}

const ehDoMes = (t: Transacao, mes: string) => t.data.startsWith(mes);
const soma = (ts: Transacao[]) => ts.reduce((s, t) => s + t.valor, 0);

export interface ResumoMes {
  receitas: number;
  despesas: number;
  saldo: number;
  /** % da receita que sobrou; null sem receita no mês */
  poupancaPct: number | null;
}

export function resumoDoMes(txs: Transacao[], mes: string): ResumoMes {
  const doMes = txs.filter((t) => ehDoMes(t, mes));
  const receitas = soma(doMes.filter((t) => t.tipo === "receita"));
  const despesas = soma(doMes.filter((t) => t.tipo === "despesa"));
  const saldo = receitas - despesas;
  return { receitas, despesas, saldo, poupancaPct: receitas > 0 ? (saldo / receitas) * 100 : null };
}

/** Variação % entre dois valores; null quando a base é zero. */
export function variacaoPct(atual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return ((atual - anterior) / Math.abs(anterior)) * 100;
}

export function evolucaoMensal(txs: Transacao[], hoje: Date, n = 6) {
  return ultimosMeses(hoje, n).map((mes) => {
    const r = resumoDoMes(txs, mes);
    const [y, m] = mes.split("-").map(Number);
    const rotulo = new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    return { mes: rotulo, receitas: r.receitas, despesas: r.despesas };
  });
}

/** Total por categoria no mês, maiores primeiro; além de `max` vira "Outros". */
export function porCategoria(txs: Transacao[], mes: string, tipo: "receita" | "despesa", max = 5) {
  const mapa = new Map<string, number>();
  for (const t of txs) {
    if (t.tipo !== tipo || !ehDoMes(t, mes)) continue;
    mapa.set(t.categoria, (mapa.get(t.categoria) ?? 0) + t.valor);
  }
  const ordenado = [...mapa.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  if (ordenado.length <= max + 1) return ordenado;
  const resto = ordenado.slice(max).reduce((s, c) => s + c.value, 0);
  return [...ordenado.slice(0, max), { name: "Outros", value: resto }];
}

/** Receitas por categoria: valor no mês e acumulado no ano de `hoje`. */
export function receitasPorCategoria(txs: Transacao[], hoje: Date) {
  const mes = anoMes(hoje);
  const ano = String(hoje.getFullYear());
  const mapa = new Map<string, { mesAtual: number; acumuladoAno: number }>();
  for (const t of txs) {
    if (t.tipo !== "receita" || !t.data.startsWith(ano)) continue;
    const atual = mapa.get(t.categoria) ?? { mesAtual: 0, acumuladoAno: 0 };
    atual.acumuladoAno += t.valor;
    if (ehDoMes(t, mes)) atual.mesAtual += t.valor;
    mapa.set(t.categoria, atual);
  }
  return [...mapa.entries()]
    .map(([categoria, v]) => ({ categoria, ...v }))
    .sort((a, b) => b.acumuladoAno - a.acumuladoAno);
}

/** Série mensal (para sparkline) de receitas ou despesas. */
export function serieMensal(txs: Transacao[], hoje: Date, tipo: "receita" | "despesa", n = 8): number[] {
  return ultimosMeses(hoje, n).map((mes) => soma(txs.filter((t) => t.tipo === tipo && ehDoMes(t, mes))));
}

/** "AAAA-MM-DD" no fuso do aparelho. Evita toISOString(), que usa UTC e no Brasil vira o dia seguinte depois das 21h. */
export interface SituacaoOrcamento {
  situacao: "dentro" | "acima";
  /** dentro: % do orçamento já usado. acima: % gasto além do orçado. */
  pct: number;
}

/** Quanto do total orçado foi gasto. Sem orçamento definido não há o que comparar (null). */
export function situacaoDoOrcamento(orcado: number, gasto: number): SituacaoOrcamento | null {
  if (!(orcado > 0)) return null;
  return gasto > orcado
    ? { situacao: "acima", pct: Math.round(((gasto - orcado) / orcado) * 100) }
    : { situacao: "dentro", pct: Math.round((gasto / orcado) * 100) };
}

export function hojeLocal(d: Date = new Date()): string {
  return `${anoMes(d)}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Renda e despesa médias dos últimos 3 meses FECHADOS que têm algum lançamento.
 * O mês corrente fica fora (está pela metade e subestimaria a despesa); sem nenhum mês
 * fechado com dado, usa o mês corrente.
 */
export function mediaMensal(txs: Transacao[], hoje: Date) {
  const fechados = ultimosMeses(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1), 3)
    .filter((m) => txs.some((t) => t.data.startsWith(m)));
  const meses = fechados.length > 0 ? fechados : [anoMes(hoje)];
  const r = meses.map((m) => resumoDoMes(txs, m));
  const n = meses.length;
  return {
    receitas: arredondar(r.reduce((s, x) => s + x.receitas, 0) / n),
    despesas: arredondar(r.reduce((s, x) => s + x.despesas, 0) / n),
    temDado: txs.some((t) => meses.some((m) => t.data.startsWith(m))),
  };
}
