import { useCallback, useEffect, useState } from "react";
import {
  carregarRegras,
  gerarOcorrencias,
  salvarRegras,
  type TransacaoRecorrente,
  type RecorrenteForm,
} from "@/lib/recorrentes";
import { generateId } from "@/lib/format";
import type { Transacao } from "@/stores/transacaoStore";

function hoje(): string {
  return new Date().toISOString().slice(0, 10);
}

export function useRecorrentes() {
  const [regras, setRegras] = useState<TransacaoRecorrente[]>([]);
  const [carregado, setCarregado] = useState(false);

  // Carrega regras criptografadas do storage (async)
  useEffect(() => {
    let cancelado = false;
    carregarRegras().then((dados) => {
      if (!cancelado) {
        setRegras(dados);
        setCarregado(true);
      }
    });
    return () => { cancelado = true; };
  }, []);

  // Persiste ao mudar (somente apos carregamento inicial)
  useEffect(() => {
    if (!carregado) return;
    salvarRegras(regras);
  }, [regras, carregado]);

  const adicionar = useCallback((dados: RecorrenteForm) => {
    const nova: TransacaoRecorrente = {
      ...dados,
      id: generateId(),
      criadoEm: new Date().toISOString(),
    };
    setRegras((prev) => [nova, ...prev]);
    return nova;
  }, []);

  const atualizar = useCallback((id: string, dados: Partial<RecorrenteForm>) => {
    setRegras((prev) => prev.map((r) => (r.id === id ? { ...r, ...dados } : r)));
  }, []);

  const remover = useCallback((id: string) => {
    setRegras((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const alternarAtiva = useCallback((id: string) => {
    setRegras((prev) => prev.map((r) => (r.id === id ? { ...r, ativa: !r.ativa } : r)));
  }, []);

  /** Materializa ocorrencias pendentes ate hoje, retornando o draft de transacoes. */
  const previewOcorrencias = useCallback(
    (limite?: Date): Array<{ regraId: string; transacao: Omit<Transacao, "id"> }> => {
      const ate = limite ?? new Date();
      return regras.flatMap((regra) =>
        gerarOcorrencias(regra, ate).map((transacao) => ({ regraId: regra.id, transacao }))
      );
    },
    [regras]
  );

  /** Marca uma regra como "gerada ate a data dada" (para nao duplicar lancamentos). */
  const marcarGerada = useCallback((id: string, dataReferencia: string = hoje()) => {
    setRegras((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ultimaGeracao: dataReferencia } : r))
    );
  }, []);

  return {
    regras,
    carregado,
    adicionar,
    atualizar,
    remover,
    alternarAtiva,
    previewOcorrencias,
    marcarGerada,
  };
}
