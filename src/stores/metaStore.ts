import { create, type StateCreator } from "zustand";
import { devtools } from "zustand/middleware";

const IS_DEV = import.meta.env.DEV;

function withDevtools<T extends object>(
  name: string,
  initializer: StateCreator<T, [["zustand/devtools", never]]>
): StateCreator<T, [], [["zustand/devtools", never]]> {
  if (IS_DEV) return devtools(initializer, { name });
  return initializer as unknown as StateCreator<T, [], [["zustand/devtools", never]]>;
}

export type PrioridadeMeta = "alta" | "media" | "baixa";
export type StatusMeta = "em_andamento" | "concluida" | "pausada" | "atrasada";

export interface AporteMeta {
  id: string;
  data: string;
  valor: number;
  instrumento: string;
  observacao?: string;
}

export interface MetaFinanceira {
  id: string;
  nome: string;
  emoji: string;
  categoria: string;
  valorAlvo: number;
  valorAtual: number;
  dataAlvo: string;
  prioridade: PrioridadeMeta;
  cor: string;
  instrumento: string;
  observacao?: string;
  aportes: AporteMeta[];
  status: StatusMeta;
  aporteMensal: number;
  pessoaId?: string | null;
}

interface MetaStore {
  metas: MetaFinanceira[];
  // Actions
  setMetas: (metas: MetaFinanceira[]) => void;
  addMeta: (meta: MetaFinanceira) => void;
  updateMeta: (id: string, dados: Partial<MetaFinanceira>) => void;
  removeMeta: (id: string) => void;
  addAporte: (metaId: string, aporte: AporteMeta) => void;
  // Derived
  progressoTotal: () => number;
  metasPorStatus: () => Record<StatusMeta, MetaFinanceira[]>;
  metasAtrasadas: () => MetaFinanceira[];
}

export const useMetaStore = create<MetaStore>()(
  withDevtools("meta-store",
    (set, get) => ({
      metas: [],

      setMetas: (metas) => set({ metas }),

      addMeta: (meta) =>
        set((state) => ({ metas: [...state.metas, meta] })),

      updateMeta: (id, dados) =>
        set((state) => ({
          metas: state.metas.map(m => m.id === id ? { ...m, ...dados } : m),
        })),

      removeMeta: (id) =>
        set((state) => ({ metas: state.metas.filter(m => m.id !== id) })),

      addAporte: (metaId, aporte) =>
        set((state) => ({
          metas: state.metas.map(m => {
            if (m.id !== metaId) return m;
            const novoValor = m.valorAtual + aporte.valor;
            return {
              ...m,
              valorAtual: novoValor,
              aportes: [...m.aportes, aporte],
              status: novoValor >= m.valorAlvo ? "concluida" : m.status,
            };
          }),
        })),

      progressoTotal: () => {
        const { metas } = get();
        if (!metas.length) return 0;
        const totalAlvo = metas.reduce((s, m) => s + m.valorAlvo, 0);
        const totalAtual = metas.reduce((s, m) => s + m.valorAtual, 0);
        return totalAlvo > 0 ? Math.round((totalAtual / totalAlvo) * 100) : 0;
      },

      metasPorStatus: () => {
        const statuses: StatusMeta[] = ["em_andamento", "concluida", "pausada", "atrasada"];
        return statuses.reduce((acc, status) => {
          acc[status] = get().metas.filter(m => m.status === status);
          return acc;
        }, {} as Record<StatusMeta, MetaFinanceira[]>);
      },

      metasAtrasadas: () => {
        const hoje = new Date().toISOString().split("T")[0];
        return get().metas.filter(m => m.status !== "concluida" && m.dataAlvo < hoje);
      },
    }),
  )
);
