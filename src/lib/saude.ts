import type { Transacao } from "@/stores/transacaoStore";
import type { Conta } from "@/stores/contaStore";
import type { MetaFinanceira } from "@/stores/metaStore";
import { anoMes, resumoDoMes, ultimosMeses } from "@/lib/painel";

/**
 * Score de saúde financeira: 6 áreas, cada uma de 1 a 100, calculadas só com dado real.
 * Área sem dado suficiente fica `null` e sai da média ponderada (o peso é redistribuído),
 * em vez de virar um número inventado.
 */

export type ChaveArea = "reserva" | "divida" | "poupanca" | "investimento" | "planejamento" | "protecao";

export interface Area {
  key: ChaveArea;
  /** 1..100, ou null quando não há dado para avaliar */
  score: number | null;
  /** Frase curta com o número que gerou a nota (ex.: "3,2 meses de despesas") */
  base: string;
}

// Formatos mínimos dos registros guardados em natus_registros (os tipos completos moram nas telas).
export interface DividaSaude { parcela: number; pago: boolean }
export interface InvestimentoSaude { classe: string; current_value: number; aporte_monthly: number; auto_aporte: boolean }
export interface SeguroSaude { type: string; endDate: string }

export interface EntradaSaude {
  hoje: Date;
  transacoes: Transacao[];
  contas: Conta[];
  dividas: DividaSaude[];
  investimentos: InvestimentoSaude[];
  metas: MetaFinanceira[];
  seguros: SeguroSaude[];
}

export const PESOS: Record<ChaveArea, number> = {
  reserva: 20, divida: 20, poupanca: 20, investimento: 20, planejamento: 10, protecao: 10,
};

/** Mantém a nota em 1..100, inteira. */
export const nota = (v: number) => Math.round(Math.min(100, Math.max(1, v)));

/** Interpolação linear: `x` em [de, ate] vira [1, 100] (ou o inverso quando de > ate). */
const escala = (x: number, de: number, ate: number) => nota(1 + ((x - de) / (ate - de)) * 99);

const pct = (v: number) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const num = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/**
 * Renda e despesa médias dos últimos 3 meses FECHADOS que têm algum lançamento.
 * O mês corrente fica fora (está pela metade e subestimaria a despesa); sem nenhum mês
 * fechado com dado, usa o mês corrente.
 */
export function mediasFechadas(txs: Transacao[], hoje: Date) {
  const fechados = ultimosMeses(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1), 3)
    .filter((m) => txs.some((t) => t.data.startsWith(m)));
  const meses = fechados.length > 0 ? fechados : [anoMes(hoje)];
  const r = meses.map((m) => resumoDoMes(txs, m));
  const n = meses.length;
  return {
    receitas: r.reduce((s, x) => s + x.receitas, 0) / n,
    despesas: r.reduce((s, x) => s + x.despesas, 0) / n,
    temDado: txs.some((t) => meses.some((m) => t.data.startsWith(m))),
  };
}

/** Reserva: meses de despesa cobertos pelo saldo em conta corrente/poupança. 0 → 1 · 6+ meses → 100. */
function reserva(e: EntradaSaude, despesas: number): Area {
  const liquido = e.contas
    .filter((c) => c.ativa && (c.tipo === "corrente" || c.tipo === "poupanca"))
    .reduce((s, c) => s + Math.max(0, c.saldo), 0);
  if (despesas <= 0) return { key: "reserva", score: null, base: "Sem despesas registradas para comparar" };
  const meses = liquido / despesas;
  return { key: "reserva", score: escala(meses, 0, 6), base: `${num(meses)} meses de despesas em caixa` };
}

/** Dívidas: parcelas do mês ÷ renda. 0% → 100 · 50%+ → 1. */
function divida(e: EntradaSaude, receitas: number): Area {
  const parcelas = e.dividas.filter((d) => !d.pago).reduce((s, d) => s + d.parcela, 0);
  if (parcelas === 0) return { key: "divida", score: 100, base: "Nenhuma dívida ativa" };
  if (receitas <= 0) return { key: "divida", score: 1, base: "Há parcelas e nenhuma renda registrada" };
  const comp = parcelas / receitas;
  return { key: "divida", score: escala(comp, 0.5, 0), base: `${pct(comp)} da renda em parcelas` };
}

/** Poupança: (renda − despesa) ÷ renda. 0% ou negativo → 1 · 20%+ → 100. */
function poupanca(receitas: number, despesas: number): Area {
  if (receitas <= 0) return { key: "poupanca", score: null, base: "Sem renda registrada" };
  const taxa = (receitas - despesas) / receitas;
  return { key: "poupanca", score: escala(taxa, 0, 0.2), base: `${pct(taxa)} da renda sobra no mês` };
}

/**
 * Investimentos: 60% patrimônio (12 meses de despesa investidos = cheio) +
 * 25% diversificação (3+ classes = cheio) + 15% regularidade (algum aporte mensal).
 */
function investimento(e: EntradaSaude, despesas: number): Area {
  const ativos = e.investimentos.filter((i) => i.current_value > 0);
  if (ativos.length === 0) return { key: "investimento", score: 1, base: "Nenhum investimento registrado" };
  const total = ativos.reduce((s, i) => s + i.current_value, 0);
  const meses = despesas > 0 ? total / despesas : 12;
  const classes = new Set(ativos.map((i) => i.classe)).size;
  const regular = ativos.some((i) => i.auto_aporte || i.aporte_monthly > 0);
  const v = 60 * Math.min(1, meses / 12) + 25 * Math.min(1, (classes - 1) / 2) + (regular ? 15 : 0);
  const partes = [`${num(meses)} meses de despesa investidos`, `${classes} ${classes === 1 ? "classe" : "classes"}`];
  if (regular) partes.push("com aporte mensal");
  return { key: "investimento", score: nota(v), base: partes.join(" · ") };
}

/**
 * Planejamento: 4 critérios de 25 pontos — lança movimentação nos 3 últimos meses,
 * tem meta ativa, alguma meta com aporte mensal definido, tem meta de aposentadoria.
 */
function planejamento(e: EntradaSaude): Area {
  const meses = ultimosMeses(e.hoje, 3);
  const regular = meses.every((m) => e.transacoes.some((t) => t.data.startsWith(m)));
  const ativas = e.metas.filter((m) => m.status !== "concluida");
  const comAporte = ativas.some((m) => m.aporteMensal > 0);
  const aposent = e.metas.some((m) => /aposent/i.test(`${m.nome} ${m.categoria}`));
  const ok = [regular, ativas.length > 0, comAporte, aposent];
  const nomes = ["lançamentos em dia", "meta ativa", "aporte mensal", "meta de aposentadoria"];
  const feitos = nomes.filter((_, i) => ok[i]);
  return {
    key: "planejamento",
    score: nota(ok.filter(Boolean).length * 25),
    base: feitos.length ? feitos.join(" · ") : "Nenhum critério atendido",
  };
}

/** Proteção: saúde 40 + vida 30 + bens (veículo/residencial) 20 + nenhuma apólice vencida 10. */
function protecao(e: EntradaSaude): Area {
  const hoje = anoMes(e.hoje) + "-" + String(e.hoje.getDate()).padStart(2, "0");
  const vigentes = e.seguros.filter((s) => s.endDate >= hoje);
  if (e.seguros.length === 0) return { key: "protecao", score: 1, base: "Nenhum seguro registrado" };
  const tem = (t: string[]) => vigentes.some((s) => t.includes(s.type));
  const saude = tem(["saude"]), vida = tem(["vida"]), bens = tem(["veiculo", "residencial"]);
  const emDia = vigentes.length === e.seguros.length;
  const v = (saude ? 40 : 0) + (vida ? 30 : 0) + (bens ? 20 : 0) + (emDia ? 10 : 0);
  const partes = [saude && "saúde", vida && "vida", bens && "bens"].filter(Boolean) as string[];
  return {
    key: "protecao",
    score: nota(v),
    base: (partes.length ? `Cobre ${partes.join(", ")}` : "Sem cobertura vigente") + (emDia ? "" : " · há apólice vencida"),
  };
}

export function calcularSaude(e: EntradaSaude): { areas: Area[]; total: number | null } {
  const { receitas, despesas, temDado } = mediasFechadas(e.transacoes, e.hoje);
  const areas: Area[] = [
    temDado ? reserva(e, despesas) : { key: "reserva", score: null, base: "Sem movimentações registradas" },
    divida(e, receitas),
    temDado ? poupanca(receitas, despesas) : { key: "poupanca", score: null, base: "Sem movimentações registradas" },
    investimento(e, despesas),
    planejamento(e),
    protecao(e),
  ];
  const avaliadas = areas.filter((a) => a.score !== null);
  const peso = avaliadas.reduce((s, a) => s + PESOS[a.key], 0);
  const total = peso > 0
    ? Math.round(avaliadas.reduce((s, a) => s + (a.score as number) * PESOS[a.key], 0) / peso)
    : null;
  return { areas, total };
}
