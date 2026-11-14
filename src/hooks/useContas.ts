import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Conta } from "@/types/financeiro";
import { contaFromRow, contaToRow, contaPartialToRow } from "@/api/mappers";
import { checkRateLimit } from "@/lib/rate-limiter";

const QUERY_KEY = "contas";

export async function fetchContas(): Promise<Conta[]> {
  const { data, error } = await supabase
    .from("natus_contas")
    .select("*")
    .order("banco", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map(contaFromRow);
}

export function useContas() {
  return useQuery({
    queryKey: [QUERY_KEY],
    queryFn: fetchContas,
    staleTime: 1000 * 60 * 5,
  });
}

export function useCreateConta() {
  const qc = useQueryClient();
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
    onSuccess: () => qc.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
}

export function useUpdateConta() {
  const qc = useQueryClient();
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
    onSuccess: () => qc.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
}

export function useDeleteConta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      checkRateLimit("api:delete");
      const { error } = await supabase.from("natus_contas").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [QUERY_KEY] }),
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
