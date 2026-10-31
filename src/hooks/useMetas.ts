import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useMetaStore } from "@/stores/metaStore";
import type { MetaFinanceira, AporteMeta } from "@/stores/metaStore";
import { metaFromRow, metaToRow, metaPartialToRow } from "@/api/mappers";
import { checkRateLimit } from "@/lib/rate-limiter";
import { useEffect } from "react";

const QUERY_KEY = "metas";

async function fetchMetas(): Promise<MetaFinanceira[]> {
  const { data, error } = await supabase
    .from("natus_metas_financeiras")
    .select("*, natus_aportes_meta(*)")
    .order("data_alvo", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map(metaFromRow);
}

export function useMetas() {
  const { setMetas } = useMetaStore();

  const query = useQuery({
    queryKey: [QUERY_KEY],
    queryFn: fetchMetas,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (query.data) setMetas(query.data);
  }, [query.data, setMetas]);

  return query;
}

export function useCreateMeta() {
  const qc = useQueryClient();
  const { addMeta } = useMetaStore();

  return useMutation({
    mutationFn: async (dados: Omit<MetaFinanceira, "id" | "aportes">) => {
      checkRateLimit("api:write");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");
      const { data, error } = await supabase
        .from("natus_metas_financeiras")
        .insert([{ ...metaToRow(dados), user_id: user.id }])
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { ...metaFromRow(data), aportes: [] } as MetaFinanceira;
    },
    onSuccess: (meta) => {
      addMeta(meta);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useUpdateMeta() {
  const qc = useQueryClient();
  const { updateMeta } = useMetaStore();

  return useMutation({
    mutationFn: async ({ id, dados }: { id: string; dados: Partial<MetaFinanceira> }) => {
      checkRateLimit("api:write");
      const { data, error } = await supabase
        .from("natus_metas_financeiras")
        .update(metaPartialToRow(dados))
        .eq("id", id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return metaFromRow(data) as MetaFinanceira;
    },
    onSuccess: (meta) => {
      updateMeta(meta.id, meta);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useDeleteMeta() {
  const qc = useQueryClient();
  const { removeMeta } = useMetaStore();

  return useMutation({
    mutationFn: async (id: string) => {
      checkRateLimit("api:delete");
      const { error } = await supabase.from("natus_metas_financeiras").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: (id) => {
      removeMeta(id);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useAddAporte() {
  const qc = useQueryClient();
  const { addAporte } = useMetaStore();

  return useMutation({
    mutationFn: async ({ metaId, aporte }: { metaId: string; aporte: Omit<AporteMeta, "id"> }) => {
      checkRateLimit("api:write");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");
      // user_id é NOT NULL e a tabela não tem trigger que preencha (diferente de metas/contas)
      const { data, error } = await supabase
        .from("natus_aportes_meta")
        .insert([{ ...aporte, observacao: aporte.observacao ?? null, meta_id: metaId, user_id: user.id }])
        .select()
        .single();
      if (error) throw new Error(error.message);

      const { error: rpcError } = await supabase.rpc("natus_incrementar_valor_meta", { p_meta_id: metaId, p_valor: aporte.valor });
      if (rpcError) throw new Error(rpcError.message);
      return { metaId, aporte: data as AporteMeta };
    },
    onSuccess: ({ metaId, aporte }) => {
      addAporte(metaId, aporte);
      qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}
