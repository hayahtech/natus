export interface FamilyMember {
  id: string;
  name: string;
  relation: "conjuge" | "filho" | "pai_mae" | "outro";
  birthDate: string;
  linkedUserId?: string;
  /** centavos */
  monthlyIncome: number;
  receivesAllowance: boolean;
  photoUrl?: string;
  /** centavos */
  monthlySpent: number;
  activeGoals: number;
}

export interface AllowanceConfig {
  memberId: string;
  /** centavos */
  amount: number;
  payDay: number;
  sourceAccountId: string;
  savingsPercent: number;
}

export interface AllowanceExpense {
  id: string;
  memberId: string;
  date: string;
  description: string;
  category: string;
  /** centavos */
  amount: number;
}

export interface FamilyEvent {
  id: string;
  name: string;
  type: "aniversario" | "natal" | "viagem" | "volta_aulas" | "formatura" | "outro";
  date: string;
  /** centavos */
  budget: number;
  /** centavos */
  spent: number;
  /** `value` em centavos */
  items: { name: string; value: number; paid: boolean }[];
}

export interface ExpenseSplitRule {
  category: string;
  member1Pct: number;
  member2Pct: number;
}

export interface ActualSpending {
  category: string;
  /** centavos */
  member1: number;
  /** centavos */
  member2: number;
}

export type SplitMethod = "50/50" | "proporcional" | "personalizado";

// Ponto de partida do método "personalizado" (50/50 por categoria)
export const DEFAULT_SPLIT_RULES: ExpenseSplitRule[] = [
  "Moradia", "Alimentação", "Transporte", "Saúde", "Educação filhos", "Lazer",
].map((category) => ({ category, member1Pct: 50, member2Pct: 50 }));

export const CHILD_CATEGORIES = ["Lanche", "Brinquedo", "Jogo", "Escola", "Transporte", "Outro"] as const;

export const RELATION_LABELS: Record<string, string> = {
  conjuge: "Cônjuge",
  filho: "Filho(a)",
  pai_mae: "Pai/Mãe",
  outro: "Outro",
};

export const EVENT_ICONS: Record<string, string> = {
  aniversario: "🎂",
  natal: "🎄",
  viagem: "✈️",
  volta_aulas: "📚",
  formatura: "🎓",
  outro: "📅",
};

export const PIE_COLORS = [
  "hsl(var(--chart-4))",
  "hsl(var(--chart-1))",
  "hsl(var(--chart-3))",
  "hsl(var(--destructive))",
  "hsl(var(--chart-2))",
  "hsl(var(--info))",
];
