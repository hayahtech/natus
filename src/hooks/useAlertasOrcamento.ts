import { useCallback, useEffect } from "react";
import { useNotifications } from "@/contexts/NotificationContext";
import { useTransacaoStore } from "@/stores/transacaoStore";
import { useMetaStore } from "@/stores/metaStore";
import { fmt } from "@/lib/format";

interface LimiteCategoria {
  categoria: string;
  limite: number;
}

interface ConfigAlertas {
  limitesCategoria?: LimiteCategoria[];
  alertarMetasAtrasadas?: boolean;
  alertarTransacoesPendentes?: boolean;
  limiteGastoMensal?: number;
}

/**
 * Hook que monitora dados financeiros e dispara notificações inteligentes
 * quando limites de orçamento são atingidos, metas atrasam ou há itens pendentes.
 */
export function useAlertasOrcamento(config: ConfigAlertas = {}) {
  const { notifications, updateSettings } = useNotifications();
  const { transacoes, totalDespesas } = useTransacaoStore();
  const { metasAtrasadas } = useMetaStore();

  const {
    limitesCategoria = [],
    alertarMetasAtrasadas = true,
    alertarTransacoesPendentes = true,
    limiteGastoMensal,
  } = config;

  /** Verifica se já existe notificação ativa com determinado título. */
  const jaNotificado = useCallback((titulo: string) => {
    return notifications.some(n => n.title === titulo && !n.read);
  }, [notifications]);

  /** Monitora gastos por categoria versus limites definidos. */
  const verificarLimitesCategoria = useCallback(() => {
    if (!limitesCategoria.length) return [];

    const gastosPorCategoria: Record<string, number> = {};
    transacoes
      .filter(t => t.tipo === "despesa")
      .forEach(t => {
        gastosPorCategoria[t.categoria] = (gastosPorCategoria[t.categoria] ?? 0) + t.valor;
      });

    return limitesCategoria
      .filter(({ categoria, limite }) => {
        const gasto = gastosPorCategoria[categoria] ?? 0;
        return gasto > limite;
      })
      .map(({ categoria, limite }) => {
        const gasto = gastosPorCategoria[categoria] ?? 0;
        const excesso = gasto - limite;
        const pct = Math.round((gasto / limite) * 100);
        return { categoria, limite, gasto, excesso, pct };
      });
  }, [transacoes, limitesCategoria]);

  /** Monitora se gasto total do mês ultrapassa limite. */
  const verificarLimiteMensal = useCallback(() => {
    if (!limiteGastoMensal) return null;
    if (totalDespesas > limiteGastoMensal) {
      const excesso = totalDespesas - limiteGastoMensal;
      const pct = Math.round((totalDespesas / limiteGastoMensal) * 100);
      return { totalDespesas, limiteGastoMensal, excesso, pct };
    }
    return null;
  }, [totalDespesas, limiteGastoMensal]);

  /** Contagem de transações pendentes. */
  const transacoesPendentes = transacoes.filter(t => t.status === "pendente");

  /** Lista de metas atrasadas da store. */
  const metasAtrasadasLista = metasAtrasadas();

  // Retorna os alertas calculados para que a UI possa exibir banners inline
  const alertasCategoria = verificarLimitesCategoria();
  const alertaMensal = verificarLimiteMensal();

  return {
    /** Categorias que ultrapassaram o limite. */
    alertasCategoria,

    /** Alerta de limite mensal total. */
    alertaMensal,

    /** Transações com status pendente. */
    transacoesPendentes,

    /** Metas que passaram da data alvo sem ser concluídas. */
    metasAtrasadasLista: alertarMetasAtrasadas ? metasAtrasadasLista : [],

    /** Total de alertas ativos. */
    totalAlertas:
      alertasCategoria.length +
      (alertaMensal ? 1 : 0) +
      (alertarTransacoesPendentes && transacoesPendentes.length > 0 ? 1 : 0) +
      (alertarMetasAtrasadas ? metasAtrasadasLista.length : 0),

    /** Mensagem de resumo do alerta mais crítico. */
    mensagemPrincipal: () => {
      if (alertaMensal) {
        return `Gasto mensal excedeu ${fmt(alertaMensal.limiteGastoMensal)} (${alertaMensal.pct}%)`;
      }
      if (alertasCategoria.length) {
        const [a] = alertasCategoria;
        return `${a.categoria} excedeu o limite em ${fmt(a.excesso)}`;
      }
      if (alertarMetasAtrasadas && metasAtrasadasLista.length) {
        return `${metasAtrasadasLista.length} meta(s) financeira(s) atrasada(s)`;
      }
      if (alertarTransacoesPendentes && transacoesPendentes.length) {
        return `${transacoesPendentes.length} transação(ões) pendente(s) de confirmação`;
      }
      return null;
    },
  };
}
