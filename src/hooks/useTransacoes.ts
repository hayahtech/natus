import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Transacao } from "@/types/financeiro";
import { transacaoFromRow, transacaoToRow, transacaoPartialToRow } from "@/api/mappers";
import { checkRateLimit } from "@/lib/rate-limiter";

export const TRANSACOES_KEY = "transacoes";

/** Tamanho do lote por requisição; o trigger do banco aceita até 1000 inserções por minuto. */
const LOTE = 200;

export async function fetchTransacoes(): Promise<Transacao[]> {
  const { data, error } = await supabase
    .from("natus_transacoes")
    .select("*")
    .order("data", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(transacaoFromRow);
}

/** Todas as transações do usuário. Filtro e recorte ficam por conta de cada tela. */
export function useTransacoes() {
  return useQuery({
    queryKey: [TRANSACOES_KEY],
    queryFn: fetchTransacoes,
    staleTime: 1000 * 60 * 2,
  });
}

async function usuarioAtual(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuário não autenticado");
  return user.id;
}

export function useCreateTransacao() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (dados: Omit<Transacao, "id">) => {
      checkRateLimit("api:write");
      const userId = await usuarioAtual();
      const { data, error } = await supabase
        .from("natus_transacoes")
        .insert([{ ...transacaoToRow(dados), user_id: userId }])
        .select()
        .single();
      if (error) throw new Error(error.message);
      return transacaoFromRow(data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [TRANSACOES_KEY] }),
  });
}

/** Grava várias transações de uma vez (recorrentes, importação de extrato). */
export function useCreateTransacoesLote() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (itens: Array<Omit<Transacao, "id">>) => {
      if (!itens.length) return 0;
      checkRateLimit("api:write");
      const userId = await usuarioAtual();
      let gravadas = 0;
      for (let i = 0; i < itens.length; i += LOTE) {
        const fatia = itens.slice(i, i + LOTE).map((t) => ({ ...transacaoToRow(t), user_id: userId }));
        const { error } = await supabase.from("natus_transacoes").insert(fatia);
        if (error) {
          throw new Error(
            gravadas > 0
              ? `${gravadas} de ${itens.length} lançamentos foram gravados antes do erro: ${error.message}`
              : error.message,
          );
        }
        gravadas += fatia.length;
      }
      return gravadas;
    },
    // Mesmo com erro no meio, parte pode ter sido gravada: recarrega sempre.
    onSettled: () => qc.invalidateQueries({ queryKey: [TRANSACOES_KEY] }),
  });
}

export function useUpdateTransacao() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, dados }: { id: string; dados: Partial<Transacao> }) => {
      checkRateLimit("api:write");
      const { data, error } = await supabase
        .from("natus_transacoes")
        .update(transacaoPartialToRow(dados))
        .eq("id", id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return transacaoFromRow(data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [TRANSACOES_KEY] }),
  });
}

/** Troca a categoria de várias transações de uma vez (auto-categorização). */
export function useRecategorizarTransacoes() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (mudancas: Array<{ id: string; categoria: string }>) => {
      if (!mudancas.length) return 0;
      checkRateLimit("api:write");
      const porCategoria = new Map<string, string[]>();
      mudancas.forEach(({ id, categoria }) => {
        porCategoria.set(categoria, [...(porCategoria.get(categoria) ?? []), id]);
      });
      for (const [categoria, ids] of porCategoria) {
        const { error } = await supabase.from("natus_transacoes").update({ categoria }).in("id", ids);
        if (error) throw new Error(error.message);
      }
      return mudancas.length;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [TRANSACOES_KEY] }),
  });
}

export function useDeleteTransacao() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      checkRateLimit("api:delete");
      const { error } = await supabase.from("natus_transacoes").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [TRANSACOES_KEY] }),
  });
}
