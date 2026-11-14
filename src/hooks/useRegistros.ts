import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { checkRateLimit } from "@/lib/rate-limiter";

/**
 * Acesso à tabela natus_registros (módulos guardados como JSON, um item por linha). O `id` do item é sempre o id da linha no banco.
 */
export type TipoRegistro =
  | "investimento"
  | "consorcio"
  | "familia_membro"
  | "familia_mesada"
  | "familia_gasto_mesada"
  | "familia_evento"
  | "familia_regra_divisao"
  | "divida"
  | "compra_planejada"
  | "garantia"
  | "seguro"
  | "documento"
  | "recorrente"
  | "regra_categoria"
  | "cenario_aposentadoria"
  | "orcamento";

type ComId = { id: string };

// O client tipado não conhece a tabela nova; isola o cast aqui.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tabela = () => (supabase as any).from("natus_registros");

async function listar<T extends ComId>(tipo: TipoRegistro): Promise<T[]> {
  const { data, error } = await tabela()
    .select("id, dados")
    .eq("tipo", tipo)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as { id: string; dados: Omit<T, "id"> }[]).map(
    (r) => ({ ...r.dados, id: r.id }) as T,
  );
}

/** Todos os registros do usuário, de todos os tipos (backup/portabilidade). */
export async function fetchTodosRegistros(): Promise<Array<{ id: string; tipo: string; dados: unknown }>> {
  const { data, error } = await tabela().select("id, tipo, dados").order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

function semId<T extends ComId>(item: T | Omit<T, "id">): Omit<T, "id"> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, ...resto } = item as T;
  return resto;
}

export function useRegistros<T extends ComId>(tipo: TipoRegistro) {
  const qc = useQueryClient();
  const key = ["registros", tipo];

  const query = useQuery({ queryKey: key, queryFn: () => listar<T>(tipo), staleTime: 1000 * 60 * 5 });

  const invalidar = () => qc.invalidateQueries({ queryKey: key });

  const criar = useMutation({
    mutationFn: async (item: T | Omit<T, "id">) => {
      checkRateLimit("api:write");
      const { data, error } = await tabela()
        .insert([{ tipo, dados: semId<T>(item) }])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return (data as { id: string }).id;
    },
    onSuccess: invalidar,
  });

  const atualizar = useMutation({
    mutationFn: async (item: T) => {
      checkRateLimit("api:write");
      const { error } = await tabela().update({ dados: semId<T>(item) }).eq("id", item.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidar,
  });

  const remover = useMutation({
    mutationFn: async (id: string) => {
      checkRateLimit("api:delete");
      const { error } = await tabela().delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidar,
  });

  return { ...query, itens: query.data ?? [], criar, atualizar, remover };
}

/**
 * Leva para o banco o que versões antigas guardavam só no aparelho (localStorage cifrado).
 * Roda uma vez por montagem, só quando o banco ainda não tem nenhum item do tipo.
 * A cópia local só é apagada depois que tudo foi gravado; se falhar, tenta de novo na próxima visita.
 */
export function useMigrarDoAparelho<T extends ComId>(
  registros: { isSuccess: boolean; itens: T[]; criar: { mutateAsync: (item: T) => Promise<string> } },
  carregarLocal: () => Promise<T[]>,
  limparLocal: () => void,
) {
  const tentou = useRef(false);
  const { isSuccess, itens, criar } = registros;

  useEffect(() => {
    if (!isSuccess || tentou.current) return;
    tentou.current = true;
    if (itens.length > 0) return;

    (async () => {
      const locais = await carregarLocal();
      if (!locais.length) return;
      for (const item of locais) await criar.mutateAsync(item);
      limparLocal();
    })().catch((erro) => {
      console.warn("Natus: migração dos dados do aparelho não concluída", erro);
    });
  }, [isSuccess, itens.length, criar, carregarLocal, limparLocal]);
}
