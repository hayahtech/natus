import { supabase } from "./supabase";

/**
 * Prazo de retencao de dados financeiros conforme Politica de Privacidade.
 * Transacoes com mais de RETENTION_YEARS sao excluidas automaticamente.
 *
 * LGPD Art. 16 — dados devem ser eliminados apos o termino do tratamento,
 * salvo obrigacao legal de conservacao.
 */
export const RETENTION_YEARS = 5;

/** Retorna a data-limite (YYYY-MM-DD) — tudo ANTES disso pode ser purgado. */
export function dataLimiteRetencao(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - RETENTION_YEARS);
  return d.toISOString().slice(0, 10);
}

export interface PurgeResult {
  transacoesRemovidas: number;
  erro: string | null;
}

/**
 * Remove transacoes do usuario atual com data anterior ao prazo de retencao.
 * Roda client-side — pode ser chamada no login ou em schedule.
 */
export async function purgarDadosAntigos(): Promise<PurgeResult> {
  const limite = dataLimiteRetencao();

  // Conta quantas serao afetadas (para log/retorno)
  const { count, error: countErr } = await supabase
    .from("natus_transacoes")
    .select("id", { count: "exact", head: true })
    .lt("data", limite);

  if (countErr) {
    return { transacoesRemovidas: 0, erro: countErr.message };
  }

  if (!count || count === 0) {
    return { transacoesRemovidas: 0, erro: null };
  }

  // Deleta em batch
  const { error: delErr } = await supabase
    .from("natus_transacoes")
    .delete()
    .lt("data", limite);

  if (delErr) {
    return { transacoesRemovidas: 0, erro: delErr.message };
  }

  return { transacoesRemovidas: count, erro: null };
}

/**
 * Checa se ha dados alem do prazo de retencao.
 * Util para mostrar aviso antes de purgar.
 */
export async function contarDadosExpirados(): Promise<number> {
  const limite = dataLimiteRetencao();

  const { count, error } = await supabase
    .from("natus_transacoes")
    .select("id", { count: "exact", head: true })
    .lt("data", limite);

  if (error) return 0;
  return count ?? 0;
}
