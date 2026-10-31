export type ConsorcioStatus = "ativo" | "aguardando" | "contemplado" | "bem_adquirido" | "encerrado" | "cancelado";

export interface ConsorcioContemplacao {
  forma: "sorteio" | "lance_livre" | "lance_fixo";
  data: string;
  valorLance?: number;
}

export interface Consorcio {
  id: string;
  nome: string;
  administradora: string;
  tipoBem: "imovel" | "veiculo" | "maquina" | "servico";
  bemPretendido: "imovel" | "veiculo" | "maquina" | "servico";
  grupo: string;
  cota: string;
  valorCredito: number;
  valorParcela: number;
  parcelaAtual: number;
  prazoMeses: number;
  totalParcelas: number;
  parcelasPagas: number;
  taxaAdministracao: number;
  taxaTipo: "mensal" | "total";
  dataInicio: string;
  status: ConsorcioStatus;
  contemplado: boolean;
  contemplacao?: ConsorcioContemplacao;
  lance?: number;
  observacoes?: string;
  /** Membro da família dono; null = do casal */
  pessoaId?: string | null;
}

export const consorcioStatusLabels: Record<ConsorcioStatus, string> = {
  ativo: "Ativo",
  aguardando: "Aguardando",
  contemplado: "Contemplado",
  bem_adquirido: "Bem Adquirido",
  encerrado: "Encerrado",
  cancelado: "Cancelado",
};

export const consorcioStatusColors: Record<ConsorcioStatus, string> = {
  ativo: "bg-blue-100 text-blue-700",
  aguardando: "bg-yellow-100 text-yellow-700",
  contemplado: "bg-green-100 text-green-700",
  bem_adquirido: "bg-emerald-100 text-emerald-700",
  encerrado: "bg-gray-100 text-gray-600",
  cancelado: "bg-red-100 text-red-700",
};
