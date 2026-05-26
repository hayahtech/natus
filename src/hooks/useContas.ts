import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useContaStore } from "@/stores/contaStore";
import type { Conta } from "@/stores/contaStore";
import { contaFromRow, contaToRow, contaPartialToRow } from "@/api/mappers";
import { checkRateLimit } from "@/lib/rate-limiter";
import { useEffect } from "react";

const QUERY_KEY = "contas";

async function fetchContas(): Promise<Conta[]> {
  const { data, error } = await supabase
    .from("natus_contas")
    .select("*")
    .order("banco", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map(contaFromRow);
}

export function useContas() {
  const { setContas } = useContaStore();

  const query = useQuery({
    queryKey: [QUERY_KEY],
    queryFn: fetchContas,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (query.data) setContas(query.data);
  }, [query.data, setContas]);

  return query;
}

export function useCreateConta() {
  const qc = useQueryClient();
  const { addConta } = useContaStore();

  return useMutation({
    mutationFn: async (dados: Omit<Conta, "id">) => {
      checkRateLimit("api:write");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");
      const { data, error } = await supabase
        .from("natus_contas")
        .insert([{ ...contaToRow(dados), user_id: user.id }])
        .select()
        .single();
      if (error) throw new Error(error.message);
      return contaFromRow(data);
    },
    onSuccess: (conta) => {
      addConta(conta);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useUpdateConta() {
  const qc = useQueryClient();
  const { updateConta } = useContaStore();

  return useMutation({
    mutationFn: async ({ id, dados }: { id: string; dados: Partial<Conta> }) => {
      checkRateLimit("api:write");
      const { data, error } = await supabase
        .from("natus_contas")
        .update(contaPartialToRow(dados))
        .eq("id", id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return contaFromRow(data);
    },
    onSuccess: (conta) => {
      updateConta(conta.id, conta);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useDeleteConta() {
  const qc = useQueryClient();
  const { removeConta } = useContaStore();

  return useMutation({
    mutationFn: async (id: string) => {
      checkRateLimit("api:delete");
      const { error } = await supabase.from("natus_contas").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: (id) => {
      removeConta(id);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useSaldoTotal() {
  return useQuery({
    queryKey: ["saldo-total"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("natus_contas")
        .select("saldo, ativa, tipo")
        .eq("ativa", true);
      if (error) throw new Error(error.message);
      const total = (data ?? []).reduce((s, c) => s + Number(c.saldo), 0);
      const porTipo = (data ?? []).reduce((acc, c) => {
        acc[c.tipo as string] = (acc[c.tipo as string] ?? 0) + Number(c.saldo);
        return acc;
      }, {} as Record<string, number>);
      return { total, porTipo };
    },
    staleTime: 1000 * 60 * 3,
  });
}
