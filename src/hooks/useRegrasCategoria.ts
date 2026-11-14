import { useCallback, useMemo } from "react";
import {
  aplicarLote,
  carregarRegrasDoAparelho,
  limparRegrasDoAparelho,
  type RegraCategoria,
  type RegraCategoriaForm,
} from "@/lib/auto-categorizacao";
import { useMigrarDoAparelho, useRegistros } from "@/hooks/useRegistros";
import { useRecategorizarTransacoes, useTransacoes } from "@/hooks/useTransacoes";

/** Regras de auto-categorização, guardadas no banco (natus_registros, tipo "regra_categoria"). */
export function useRegrasCategoria() {
  const reg = useRegistros<RegraCategoria>("regra_categoria");
  useMigrarDoAparelho(reg, carregarRegrasDoAparelho, limparRegrasDoAparelho);

  const { data: transacoes } = useTransacoes();
  const recategorizar = useRecategorizarTransacoes();

  const { itens, criar, atualizar: atualizarReg, remover: removerReg } = reg;
  const regras = useMemo(() => [...itens].reverse(), [itens]);

  const adicionar = useCallback(
    (dados: RegraCategoriaForm) =>
      criar.mutateAsync({ ...dados, criadoEm: new Date().toISOString(), acertos: 0 }),
    [criar],
  );

  const mudar = useCallback(
    (id: string, mudanca: Partial<RegraCategoria>) => {
      const atual = itens.find((r) => r.id === id);
      if (!atual) return Promise.reject(new Error("Regra não encontrada"));
      return atualizarReg.mutateAsync({ ...atual, ...mudanca });
    },
    [itens, atualizarReg],
  );

  const atualizar = useCallback((id: string, dados: Partial<RegraCategoriaForm>) => mudar(id, dados), [mudar]);

  const remover = useCallback((id: string) => removerReg.mutateAsync(id), [removerReg]);

  const alternarAtiva = useCallback(
    (id: string) => {
      const atual = itens.find((r) => r.id === id);
      return mudar(id, { ativa: !atual?.ativa });
    },
    [itens, mudar],
  );

  /** Calcula sugestões sem aplicar. */
  const calcularSugestoes = useCallback(() => aplicarLote(transacoes ?? [], regras), [transacoes, regras]);

  /** Grava no banco a categoria sugerida de cada transação e soma os acertos de cada regra. */
  const aplicarTodas = useCallback(async () => {
    const sugestoes = aplicarLote(transacoes ?? [], regras);
    if (!sugestoes.length) return 0;

    await recategorizar.mutateAsync(
      sugestoes.map(({ id, categoriaSugerida }) => ({ id, categoria: categoriaSugerida })),
    );

    const acertosPorRegra = new Map<string, number>();
    sugestoes.forEach(({ regraId }) => acertosPorRegra.set(regraId, (acertosPorRegra.get(regraId) ?? 0) + 1));
    for (const [regraId, acertos] of acertosPorRegra) {
      const regra = itens.find((r) => r.id === regraId);
      if (regra) await atualizarReg.mutateAsync({ ...regra, acertos: regra.acertos + acertos });
    }
    return sugestoes.length;
  }, [transacoes, regras, itens, recategorizar, atualizarReg]);

  return {
    regras,
    carregado: !reg.isLoading,
    erro: reg.error,
    adicionar,
    atualizar,
    remover,
    alternarAtiva,
    calcularSugestoes,
    aplicarTodas,
  };
}
