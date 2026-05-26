import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useTransacaoStore } from "@/stores/transacaoStore";
import type { Transacao, FiltroTransacoes } from "@/stores/transacaoStore";
import { transacaoFromRow, transacaoToRow, transacaoPartialToRow } from "@/api/mappers";
import { checkRateLimit } from "@/lib/rate-limiter";
import { useEffect } from "react";

const QUERY_KEY = "transacoes";

async function fetchTransacoes(filtros?: Partial<FiltroTransacoes>): Promise<Transacao[]> {
  let query = supabase
    .from("natus_transacoes")
    .select("*")
    .order("data", { ascending: false });

  if (filtros?.tipo && filtros.tipo !== "todas") query = query.eq("tipo", filtros.tipo);
  if (filtros?.categoria) query = query.eq("categoria", filtros.categoria);
  if (filtros?.conta) query = query.eq("conta", filtros.conta);
  if (filtros?.status && filtros.status !== "todas") query = query.eq("status", filtros.status);
  if (filtros?.dataInicio) query = query.gte("data", filtros.dataInicio);
  if (filtros?.dataFim) query = query.lte("data", filtros.dataFim);
  if (filtros?.valorMin !== null && filtros?.valorMin !== undefined) query = query.gte("valor", filtros.valorMin);
  if (filtros?.valorMax !== null && filtros?.valorMax !== undefined) query = query.lte("valor", filtros.valorMax);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(transacaoFromRow);
}

export function useTransacoes(filtros?: Partial<FiltroTransacoes>) {
  const { setTransacoes } = useTransacaoStore();

  const query = useQuery({
    queryKey: [QUERY_KEY, filtros],
    queryFn: () => fetchTransacoes(filtros),
    staleTime: 1000 * 60 * 2,
  });

  useEffect(() => {
    if (query.data) setTransacoes(query.data);
  }, [query.data, setTransacoes]);

  return query;
}

export function useCreateTransacao() {
  const qc = useQueryClient();
  const { addTransacao } = useTransacaoStore();

  return useMutation({
    mutationFn: async (dados: Omit<Transacao, "id">) => {
      checkRateLimit("api:write");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");
      const { data, error } = await supabase
        .from("natus_transacoes")
        .insert([{ ...transacaoToRow(dados), user_id: user.id }])
        .select()
        .single();
      if (error) throw new Error(error.message);
      return transacaoFromRow(data);
    },
    onSuccess: (tx) => {
      addTransacao(tx);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useUpdateTransacao() {
  const qc = useQueryClient();
  const { updateTransacao } = useTransacaoStore();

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
    onSuccess: (tx) => {
      updateTransacao(tx.id, tx);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useDeleteTransacao() {
  const qc = useQueryClient();
  const { removeTransacao } = useTransacaoStore();

  return useMutation({
    mutationFn: async (id: string) => {
      checkRateLimit("api:delete");
      const { error } = await supabase.from("natus_transacoes").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: (id) => {
      removeTransacao(id);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useSaldoMes(mes?: string) {
  const hoje = new Date();
  const anoMes = mes ?? `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
  const dataInicio = `${anoMes}-01`;
  const dataFim = `${anoMes}-31`;

  return useQuery({
    queryKey: ["saldo-mes", anoMes],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("natus_transacoes")
        .select("tipo, valor")
        .gte("data", dataInicio)
        .lte("data", dataFim);
      if (error) throw new Error(error.message);
      const receitas = (data ?? []).filter(t => t.tipo === "receita").reduce((s, t) => s + Number(t.valor), 0);
      const despesas = (data ?? []).filter(t => t.tipo === "despesa").reduce((s, t) => s + Number(t.valor), 0);
      return { receitas, despesas, saldo: receitas - despesas };
    },
    staleTime: 1000 * 60 * 5,
  });
}
