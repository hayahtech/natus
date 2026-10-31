import { useCallback, useEffect, useMemo, useState } from "react";
import { useRegistros } from "@/hooks/useRegistros";
import type { FamilyMember } from "@/pages/financeiro/familia/types";
import { SEM_DONO, type FiltroPessoa } from "@/lib/pessoa";

/** Pessoas que podem ser "dono" de um lançamento: os membros cadastrados em Família. */
export function usePessoas() {
  const { itens, isLoading } = useRegistros<FamilyMember>("familia_membro");
  const nomeDe = useCallback(
    (pessoaId: string | null | undefined) =>
      pessoaId ? itens.find((p) => p.id === pessoaId)?.name ?? "Pessoa removida" : "Casal",
    [itens],
  );
  return { pessoas: itens, isLoading, nomeDe };
}

// ── Filtro global (seletor do topo) ──────────────────────────────
// Preferência de visualização do aparelho: localStorage basta (não é dado do usuário).
const CHAVE = "natus.filtroPessoa";
const ouvintes = new Set<(f: FiltroPessoa) => void>();

function ler(): FiltroPessoa {
  try {
    return localStorage.getItem(CHAVE) || "todos";
  } catch {
    return "todos";
  }
}

export function useFiltroPessoa() {
  const [filtro, setFiltroLocal] = useState<FiltroPessoa>(ler);
  const { pessoas, isLoading } = usePessoas();

  useEffect(() => {
    ouvintes.add(setFiltroLocal);
    return () => {
      ouvintes.delete(setFiltroLocal);
    };
  }, []);

  const setFiltro = useCallback((f: FiltroPessoa) => {
    try {
      localStorage.setItem(CHAVE, f);
    } catch {
      /* modo privado: fica só na memória */
    }
    ouvintes.forEach((o) => o(f));
  }, []);

  // Pessoa apagada: volta para "todos" em vez de mostrar a tela vazia
  const valido = useMemo(
    () => filtro === "todos" || filtro === SEM_DONO || isLoading || pessoas.some((p) => p.id === filtro),
    [filtro, pessoas, isLoading],
  );

  return { filtro: valido ? filtro : "todos", setFiltro };
}
