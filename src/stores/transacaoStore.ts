import { create, type StateCreator } from "zustand";
import { devtools } from "zustand/middleware";

const IS_DEV = import.meta.env.DEV;

/** Aplica devtools somente em desenvolvimento. */
function withDevtools<T extends object>(
  name: string,
  initializer: StateCreator<T, [["zustand/devtools", never]]>
): StateCreator<T, [], [["zustand/devtools", never]]> {
  if (IS_DEV) return devtools(initializer, { name });
  // Em producao, retorna o initializer sem wrapper
  return initializer as unknown as StateCreator<T, [], [["zustand/devtools", never]]>;
}

export type TipoTx = "receita" | "despesa" | "transferencia";

export interface Transacao {
  id: string;
  data: string;
  descricao: string;
  categoria: string;
  conta: string;
  tipo: TipoTx;
  valor: number;
  status: "confirmada" | "pendente";
  observacao?: string;
  /** Membro da família dono do lançamento; null = do casal/da casa */
  pessoaId?: string | null;
}

export interface FiltroTransacoes {
  tipo: TipoTx | "todas";
  busca: string;
  categoria: string | null;
  conta: string | null;
  status: "confirmada" | "pendente" | "todas";
  dataInicio: string | null;
  dataFim: string | null;
  valorMin: number | null;
  valorMax: number | null;
}

const filtroInicial: FiltroTransacoes = {
  tipo: "todas",
  busca: "",
  categoria: null,
  conta: null,
  status: "todas",
  dataInicio: null,
  dataFim: null,
  valorMin: null,
  valorMax: null,
};

interface TransacaoStore {
  transacoes: Transacao[];
  filtros: FiltroTransacoes;
  // Derived
  totalReceitas: number;
  totalDespesas: number;
  saldo: number;
  // Actions
  setTransacoes: (txs: Transacao[]) => void;
  addTransacao: (tx: Transacao) => void;
  updateTransacao: (id: string, dados: Partial<Transacao>) => void;
  removeTransacao: (id: string) => void;
  setFiltros: (filtros: Partial<FiltroTransacoes>) => void;
  resetFiltros: () => void;
  transacoesFiltradas: () => Transacao[];
}

export const useTransacaoStore = create<TransacaoStore>()(
  withDevtools("transacao-store",
    (set, get) => ({
      transacoes: [],
      filtros: filtroInicial,
      totalReceitas: 0,
      totalDespesas: 0,
      saldo: 0,

      setTransacoes: (transacoes) =>
        set(() => {
          const receitas = transacoes.filter(t => t.tipo === "receita").reduce((s, t) => s + t.valor, 0);
          const despesas = transacoes.filter(t => t.tipo === "despesa").reduce((s, t) => s + t.valor, 0);
          return { transacoes, totalReceitas: receitas, totalDespesas: despesas, saldo: receitas - despesas };
        }),

      addTransacao: (tx) =>
        set((state) => {
          const transacoes = [tx, ...state.transacoes];
          const totalReceitas = tx.tipo === "receita" ? state.totalReceitas + tx.valor : state.totalReceitas;
          const totalDespesas = tx.tipo === "despesa" ? state.totalDespesas + tx.valor : state.totalDespesas;
          return { transacoes, totalReceitas, totalDespesas, saldo: totalReceitas - totalDespesas };
        }),

      updateTransacao: (id, dados) =>
        set((state) => {
          const transacoes = state.transacoes.map(t => t.id === id ? { ...t, ...dados } : t);
          const receitas = transacoes.filter(t => t.tipo === "receita").reduce((s, t) => s + t.valor, 0);
          const despesas = transacoes.filter(t => t.tipo === "despesa").reduce((s, t) => s + t.valor, 0);
          return { transacoes, totalReceitas: receitas, totalDespesas: despesas, saldo: receitas - despesas };
        }),

      removeTransacao: (id) =>
        set((state) => {
          const transacoes = state.transacoes.filter(t => t.id !== id);
          const receitas = transacoes.filter(t => t.tipo === "receita").reduce((s, t) => s + t.valor, 0);
          const despesas = transacoes.filter(t => t.tipo === "despesa").reduce((s, t) => s + t.valor, 0);
          return { transacoes, totalReceitas: receitas, totalDespesas: despesas, saldo: receitas - despesas };
        }),

      setFiltros: (partial) =>
        set((state) => ({ filtros: { ...state.filtros, ...partial } })),

      resetFiltros: () => set({ filtros: filtroInicial }),

      transacoesFiltradas: () => {
        const { transacoes, filtros } = get();
        return transacoes.filter(t => {
          if (filtros.tipo !== "todas" && t.tipo !== filtros.tipo) return false;
          if (filtros.busca && !t.descricao.toLowerCase().includes(filtros.busca.toLowerCase()) && !t.categoria.toLowerCase().includes(filtros.busca.toLowerCase())) return false;
          if (filtros.categoria && t.categoria !== filtros.categoria) return false;
          if (filtros.conta && t.conta !== filtros.conta) return false;
          if (filtros.status !== "todas" && t.status !== filtros.status) return false;
          if (filtros.dataInicio && t.data < filtros.dataInicio) return false;
          if (filtros.dataFim && t.data > filtros.dataFim) return false;
          if (filtros.valorMin !== null && t.valor < filtros.valorMin) return false;
          if (filtros.valorMax !== null && t.valor > filtros.valorMax) return false;
          return true;
        });
      },
    }),
  )
);
