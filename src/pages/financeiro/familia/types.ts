export interface FamilyMember {
  id: string;
  name: string;
  relation: "conjuge" | "filho" | "pai_mae" | "outro";
  birthDate: string;
  linkedUserId?: string;
  monthlyIncome: number;
  receivesAllowance: boolean;
  photoUrl?: string;
  monthlySpent: number;
  activeGoals: number;
}

export interface AllowanceConfig {
  memberId: string;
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
  amount: number;
}

export interface FamilyEvent {
  id: string;
  name: string;
  type: "aniversario" | "natal" | "viagem" | "volta_aulas" | "formatura" | "outro";
  date: string;
  budget: number;
  spent: number;
  items: { name: string; value: number; paid: boolean }[];
}

export interface ExpenseSplitRule {
  category: string;
  member1Pct: number;
  member2Pct: number;
}

export interface ActualSpending {
  category: string;
  member1: number;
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
  "hsl(149, 62%, 26%)",
  "hsl(213, 78%, 37%)",
  "hsl(37, 100%, 50%)",
  "hsl(0, 72%, 50%)",
  "hsl(280, 60%, 50%)",
  "hsl(180, 50%, 40%)",
];
