import type { Transacao } from "@/stores/transacaoStore";

/** Categorias consideradas rendimentos tributáveis para fins de IRPF. */
export const CATEGORIAS_TRIBUTAVEIS = ["Salário", "Freelance"] as const;

/** Categorias consideradas rendimentos isentos. */
export const CATEGORIAS_ISENTAS = ["Investimentos"] as const;

/** Categorias que são pagamentos efetuados / despesas dedutíveis (visão IRPF). */
export const CATEGORIAS_PAGAMENTOS = ["Saúde", "Educação"] as const;

export interface ResumoIRPF {
  anoBase: number;
  rendimentosTributaveis: number;
  rendimentosIsentos: number;
  doacoes: number;
  pagamentosDedutiveis: { categoria: string; total: number }[];
  totalPagamentosDedutiveis: number;
  baseCalculo: number;
}

function ano(data: string): number {
  return Number.parseInt(data.slice(0, 4), 10);
}

export function calcularResumoIRPF(transacoes: Transacao[], anoBase: number): ResumoIRPF {
  const noAno = transacoes.filter((t) => ano(t.data) === anoBase && t.status === "confirmada");

  const rendimentosTributaveis = noAno
    .filter((t) => t.tipo === "receita" && (CATEGORIAS_TRIBUTAVEIS as readonly string[]).includes(t.categoria))
    .reduce((s, t) => s + t.valor, 0);

  const rendimentosIsentos = noAno
    .filter((t) => t.tipo === "receita" && (CATEGORIAS_ISENTAS as readonly string[]).includes(t.categoria))
    .reduce((s, t) => s + t.valor, 0);

  const doacoes = noAno
    .filter((t) => t.tipo === "despesa" && t.categoria === "Outros" && /doa[çc][ãa]o/i.test(t.descricao))
    .reduce((s, t) => s + t.valor, 0);

  const pagamentosPorCategoria: Record<string, number> = {};
  noAno
    .filter((t) => t.tipo === "despesa" && (CATEGORIAS_PAGAMENTOS as readonly string[]).includes(t.categoria))
    .forEach((t) => {
      pagamentosPorCategoria[t.categoria] = (pagamentosPorCategoria[t.categoria] ?? 0) + t.valor;
    });

  const pagamentosDedutiveis = Object.entries(pagamentosPorCategoria)
    .map(([categoria, total]) => ({ categoria, total }))
    .sort((a, b) => b.total - a.total);

  const totalPagamentosDedutiveis = pagamentosDedutiveis.reduce((s, p) => s + p.total, 0);

  return {
    anoBase,
    rendimentosTributaveis,
    rendimentosIsentos,
    doacoes,
    pagamentosDedutiveis,
    totalPagamentosDedutiveis,
    baseCalculo: Math.max(rendimentosTributaveis - totalPagamentosDedutiveis, 0),
  };
}

export interface LinhaMensal {
  mes: number;
  rendimentos: number;
  pagamentosDedutiveis: number;
}

export function detalheMensalIRPF(transacoes: Transacao[], anoBase: number): LinhaMensal[] {
  const linhas: LinhaMensal[] = Array.from({ length: 12 }, (_, i) => ({
    mes: i + 1,
    rendimentos: 0,
    pagamentosDedutiveis: 0,
  }));

  transacoes
    .filter((t) => ano(t.data) === anoBase && t.status === "confirmada")
    .forEach((t) => {
      const mes = Number.parseInt(t.data.slice(5, 7), 10) - 1;
      const linha = linhas[mes];
      if (!linha) return;
      if (t.tipo === "receita" && (CATEGORIAS_TRIBUTAVEIS as readonly string[]).includes(t.categoria)) {
        linha.rendimentos += t.valor;
      }
      if (t.tipo === "despesa" && (CATEGORIAS_PAGAMENTOS as readonly string[]).includes(t.categoria)) {
        linha.pagamentosDedutiveis += t.valor;
      }
    });

  return linhas;
}
