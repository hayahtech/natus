export interface InvestmentMovement {
  date: string;
  type: "aporte" | "resgate" | "atualizacao";
  value: number;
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
  applied_value: number;
  current_value: number;
  last_update: string;
  contracted_rate: string;
  liquidity: string;
  maturity_date: string | null;
  ir_type: string;
  auto_aporte: boolean;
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
  "Renda Fixa": "149 62% 26%",
  "Renda Variável": "213 78% 37%",
  "Fundo de Investimento": "37 100% 50%",
  Previdência: "270 60% 50%",
  Criptomoeda: "330 70% 50%",
  Outro: "180 60% 35%",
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
