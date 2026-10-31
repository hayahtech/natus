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

export type TipoConta = "corrente" | "poupanca" | "investimento" | "cartao";

export interface Conta {
  id: string;
  banco: string;
  nome: string;
  tipo: TipoConta;
  saldo: number;
  cor: string;
  letra: string;
  ultimaSync: string;
  ativa: boolean;
  pessoaId?: string | null;
}

interface ContaStore {
  contas: Conta[];
  saldoTotal: number;
  saldoVisivel: boolean;
  // Actions
  setContas: (contas: Conta[]) => void;
  addConta: (conta: Conta) => void;
  updateConta: (id: string, dados: Partial<Conta>) => void;
  removeConta: (id: string) => void;
  toggleVisibilidade: () => void;
  contasAtivas: () => Conta[];
  saldoPorTipo: () => Record<TipoConta, number>;
}

export const useContaStore = create<ContaStore>()(
  withDevtools("conta-store",
    (set, get) => ({
      contas: [],
      saldoTotal: 0,
      saldoVisivel: true,

      setContas: (contas) =>
        set({
          contas,
          saldoTotal: contas.filter(c => c.ativa).reduce((s, c) => s + c.saldo, 0),
        }),

      addConta: (conta) =>
        set((state) => {
          const contas = [...state.contas, conta];
          return {
            contas,
            saldoTotal: contas.filter(c => c.ativa).reduce((s, c) => s + c.saldo, 0),
          };
        }),

      updateConta: (id, dados) =>
        set((state) => {
          const contas = state.contas.map(c => c.id === id ? { ...c, ...dados } : c);
          return {
            contas,
            saldoTotal: contas.filter(c => c.ativa).reduce((s, c) => s + c.saldo, 0),
          };
        }),

      removeConta: (id) =>
        set((state) => {
          const contas = state.contas.filter(c => c.id !== id);
          return {
            contas,
            saldoTotal: contas.filter(c => c.ativa).reduce((s, c) => s + c.saldo, 0),
          };
        }),

      toggleVisibilidade: () =>
        set((state) => ({ saldoVisivel: !state.saldoVisivel })),

      contasAtivas: () => get().contas.filter(c => c.ativa),

      saldoPorTipo: () => {
        const tipos: TipoConta[] = ["corrente", "poupanca", "investimento", "cartao"];
        return tipos.reduce((acc, tipo) => {
          acc[tipo] = get().contas
            .filter(c => c.ativa && c.tipo === tipo)
            .reduce((s, c) => s + c.saldo, 0);
          return acc;
        }, {} as Record<TipoConta, number>);
      },
    }),
  )
);
