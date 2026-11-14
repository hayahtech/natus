import { useCallback, useMemo } from "react";
import {
  carregarRegrasDoAparelho,
  gerarOcorrencias,
  limparRegrasDoAparelho,
  type TransacaoRecorrente,
  type RecorrenteForm,
} from "@/lib/recorrentes";
import { useMigrarDoAparelho, useRegistros } from "@/hooks/useRegistros";
import type { Transacao } from "@/types/financeiro";

function hoje(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Regras de transação recorrente, guardadas no banco (natus_registros, tipo "recorrente"). */
export function useRecorrentes() {
  const reg = useRegistros<TransacaoRecorrente>("recorrente");
  useMigrarDoAparelho(reg, carregarRegrasDoAparelho, limparRegrasDoAparelho);

  const { itens, criar, atualizar: atualizarReg, remover: removerReg } = reg;
  // Mais recentes primeiro, como a tela sempre mostrou.
  const regras = useMemo(() => [...itens].reverse(), [itens]);

  const adicionar = useCallback(
    (dados: RecorrenteForm) => criar.mutateAsync({ ...dados, criadoEm: new Date().toISOString() }),
    [criar],
  );

  const mudar = useCallback(
    (id: string, mudanca: Partial<TransacaoRecorrente>) => {
      const atual = itens.find((r) => r.id === id);
      if (!atual) return Promise.reject(new Error("Regra não encontrada"));
      return atualizarReg.mutateAsync({ ...atual, ...mudanca });
    },
    [itens, atualizarReg],
  );

  const atualizar = useCallback((id: string, dados: Partial<RecorrenteForm>) => mudar(id, dados), [mudar]);

  const remover = useCallback((id: string) => removerReg.mutateAsync(id), [removerReg]);

  const alternarAtiva = useCallback(
    (id: string) => {
      const atual = itens.find((r) => r.id === id);
      return mudar(id, { ativa: !atual?.ativa });
    },
    [itens, mudar],
  );

  /** Ocorrências pendentes até a data limite, sem gravar nada. */
  const previewOcorrencias = useCallback(
    (limite?: Date): Array<{ regraId: string; transacao: Omit<Transacao, "id"> }> => {
      const ate = limite ?? new Date();
      return regras.flatMap((regra) =>
        gerarOcorrencias(regra, ate).map((transacao) => ({ regraId: regra.id, transacao })),
      );
    },
    [regras],
  );

  /** Marca a regra como "gerada até a data" para não duplicar lançamentos. */
  const marcarGerada = useCallback(
    (id: string, dataReferencia: string = hoje()) => mudar(id, { ultimaGeracao: dataReferencia }),
    [mudar],
  );

  return {
    regras,
    carregado: !reg.isLoading,
    erro: reg.error,
    adicionar,
    atualizar,
    remover,
    alternarAtiva,
    previewOcorrencias,
    marcarGerada,
  };
}
