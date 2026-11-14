export interface InvestmentMovement {
  date: string;
  type: "aporte" | "resgate" | "atualizacao";
  /** centavos */
  value: number;
  /** centavos */
  balance_after: number;
  note: string;
}

export interface Investment {
  id: string;
  /** Membro da família dono; null = do casal */
  pessoaId?: string | null;
  name: string;
  classe: string;
  subclasse: string;
  institution: string;
  indexador: string;
  applied_date: string;
  /** centavos */
  applied_value: number;
  /** centavos */
  current_value: number;
  last_update: string;
  contracted_rate: string;
  liquidity: string;
  maturity_date: string | null;
  ir_type: string;
  auto_aporte: boolean;
  /** centavos */
  aporte_monthly: number;
  aporte_day: number;
  movements: InvestmentMovement[];
}

export interface BenchmarkPoint {
  month: string;
  carteira: number;
  cdi: number;
  ipca: number;
  ibov: number;
}

export const CLASSES: Record<string, string[]> = {
  "Renda Fixa": ["CDB", "LCI", "LCA", "CRI", "CRA", "Tesouro Direto", "Poupança", "Debênture"],
  "Renda Variável": ["Ação", "FII", "ETF", "BDR", "Opção"],
  "Fundo de Investimento": ["Multimercado", "Renda Fixa", "Ações", "Cambial", "Internacional"],
  Previdência: ["PGBL", "VGBL"],
  Criptomoeda: ["Bitcoin", "Ethereum", "Stablecoin", "Altcoin"],
  Outro: ["Outro"],
};

export const INDEXADORES = ["CDI", "IPCA", "IGPM", "SELIC", "Pré-fixado", "IBOVESPA", "Dólar"];
export const LIQUIDEZ = ["Diária", "D+1", "D+30", "No vencimento", "Sem liquidez"];
export const IR_TYPES = [
  "Tabela regressiva",
  "15% (ações)",
  "Isento (LCI/LCA)",
  "Isento (poupança)",
  "Outro",
];

export const classColors: Record<string, string> = {
  "Renda Fixa": "var(--chart-4)",
  "Renda Variável": "var(--chart-1)",
  "Fundo de Investimento": "var(--chart-3)",
  Previdência: "var(--chart-2)",
  Criptomoeda: "var(--chart-5)",
  Outro: "var(--info)",
};

export const DEFAULT_TARGET_ALLOCATION: Record<string, number> = {
  "Renda Fixa": 50,
  "Renda Variável": 20,
  "Fundo de Investimento": 10,
  Previdência: 10,
  Criptomoeda: 5,
  Outro: 5,
};

export const fmtPct = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
