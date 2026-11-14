import { arredondar } from "@/lib/dinheiro";
import { format, differenceInMonths, parseISO } from "date-fns";
import type { MetaFinanceira } from "@/data/metas-config";
import type { MetaFinanceira as MetaDb } from "@/types/financeiro";

// Converte a meta do banco para o formato que a tela usa
export function toView(m: MetaDb): MetaFinanceira {
  const aportes = [...m.aportes]
    .sort((a, b) => a.data.localeCompare(b.data))
    .map(a => ({ id: a.id, meta_id: m.id, date: a.data, amount: a.valor, instrument_id: a.instrumento, observation: a.observacao ?? "" }));
  const concluida = m.status === "concluida";
  return {
    id: m.id, name: m.nome, emoji: m.emoji, category: m.categoria,
    target_amount: m.valorAlvo, current_amount: m.valorAtual, instrument_id: m.instrumento,
    target_date: m.dataAlvo, priority: m.prioridade, color: m.cor, observations: m.observacao ?? "",
    created_at: aportes[0]?.date ?? format(new Date(), "yyyy-MM-dd"),
    completed_at: concluida ? (aportes[aportes.length - 1]?.date ?? format(new Date(), "yyyy-MM-dd")) : null,
    aportes,
  };
}

export function getMonthsRemaining(meta: MetaFinanceira) {
  if (!meta.target_date) return null;
  return Math.max(0, differenceInMonths(parseISO(meta.target_date), new Date()));
}

export function getMonthlyNeeded(meta: MetaFinanceira) {
  const months = getMonthsRemaining(meta);
  if (!months || months === 0) return meta.target_amount - meta.current_amount;
  return arredondar((meta.target_amount - meta.current_amount) / months);
}

export function rotuloPrioridade(p: MetaFinanceira["priority"]) {
  return p === "alta" ? "Alta" : p === "media" ? "Média" : "Baixa";
}
