// Tipos de domínio do Natus. Todo campo de dinheiro (valor, saldo, valorAlvo, valorAtual,
// aporteMensal) é inteiro em CENTAVOS — ver src/lib/dinheiro.ts.
// Os dados vêm sempre do banco (TanStack Query) — não há cópia em store.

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

