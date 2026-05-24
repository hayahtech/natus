import { supabase } from "@/lib/supabase";

export type AuditOperacao = "INSERT" | "UPDATE" | "DELETE";

export interface AuditLogEntry {
  id: number;
  user_id: string;
  tabela: string;
  operacao: AuditOperacao;
  registro_id: string | null;
  dados_antes: Record<string, unknown> | null;
  dados_depois: Record<string, unknown> | null;
  criado_em: string;
}

export const OPERACAO_LABELS: Record<AuditOperacao, string> = {
  INSERT: "Criação",
  UPDATE: "Edição",
  DELETE: "Exclusão",
};

export const TABELA_LABELS: Record<string, string> = {
  "public.natus_transacoes": "Transação",
  "public.natus_contas": "Conta",
  "public.natus_metas_financeiras": "Meta",
  "public.natus_aportes_meta": "Aporte",
};

export function formatarOperacao(operacao: AuditOperacao): string {
  return OPERACAO_LABELS[operacao] ?? operacao;
}

export function formatarTabela(tabela: string): string {
  return TABELA_LABELS[tabela] ?? tabela;
}

export async function buscarAuditLog(
  limite: number = 50
): Promise<{ data: AuditLogEntry[]; error: string | null }> {
  const { data, error } = await supabase
    .from("natus_audit_log")
    .select(
      "id, user_id, tabela, operacao, registro_id, dados_antes, dados_depois, criado_em"
    )
    .order("criado_em", { ascending: false })
    .limit(limite);

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as AuditLogEntry[], error: null };
}
