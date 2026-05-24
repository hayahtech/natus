import { useCallback, useEffect, useState } from "react";
import {
  aplicarLote,
  carregarRegras,
  salvarRegras,
  type RegraCategoria,
  type RegraCategoriaForm,
} from "@/lib/auto-categorizacao";
import { generateId } from "@/lib/format";
import { useTransacaoStore } from "@/stores/transacaoStore";

export function useRegrasCategoria() {
  const [regras, setRegras] = useState<RegraCategoria[]>([]);
  const [carregado, setCarregado] = useState(false);
  const { transacoes, updateTransacao } = useTransacaoStore();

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

  const adicionar = useCallback((dados: RegraCategoriaForm) => {
    const nova: RegraCategoria = {
      ...dados,
      id: generateId(),
      criadoEm: new Date().toISOString(),
      acertos: 0,
    };
    setRegras((prev) => [nova, ...prev]);
    return nova;
  }, []);

  const atualizar = useCallback((id: string, dados: Partial<RegraCategoriaForm>) => {
    setRegras((prev) => prev.map((r) => (r.id === id ? { ...r, ...dados } : r)));
  }, []);

  const remover = useCallback((id: string) => {
    setRegras((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const alternarAtiva = useCallback((id: string) => {
    setRegras((prev) => prev.map((r) => (r.id === id ? { ...r, ativa: !r.ativa } : r)));
  }, []);

  /** Calcula sugestoes sem aplicar. */
  const calcularSugestoes = useCallback(() => {
    return aplicarLote(transacoes, regras);
  }, [transacoes, regras]);

  /** Aplica todas as sugestoes e contabiliza acertos por regra. */
  const aplicarTodas = useCallback(() => {
    const sugestoes = aplicarLote(transacoes, regras);
    if (!sugestoes.length) return 0;

    const acertosPorRegra: Record<string, number> = {};
    sugestoes.forEach(({ id, categoriaSugerida, regraId }) => {
      updateTransacao(id, { categoria: categoriaSugerida });
      acertosPorRegra[regraId] = (acertosPorRegra[regraId] ?? 0) + 1;
    });

    setRegras((prev) =>
      prev.map((r) =>
        acertosPorRegra[r.id]
          ? { ...r, acertos: r.acertos + acertosPorRegra[r.id] }
          : r
      )
    );
    return sugestoes.length;
  }, [transacoes, regras, updateTransacao]);

  return {
    regras,
    carregado,
    adicionar,
    atualizar,
    remover,
    alternarAtiva,
    calcularSugestoes,
    aplicarTodas,
  };
}
