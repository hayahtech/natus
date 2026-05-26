import type {
  ActualSpending,
  AllowanceConfig,
  AllowanceExpense,
  ExpenseSplitRule,
  FamilyEvent,
  FamilyMember,
} from "../types";

export const mockMembers: FamilyMember[] = [
  { id: "f1", name: "Você", relation: "conjuge", birthDate: "1988-06-15", monthlyIncome: 8500, receivesAllowance: false, monthlySpent: 4200, activeGoals: 3 },
  { id: "f2", name: "Ana (Cônjuge)", relation: "conjuge", birthDate: "1990-03-22", monthlyIncome: 4500, receivesAllowance: false, monthlySpent: 3800, activeGoals: 2 },
  { id: "f3", name: "Pedro", relation: "filho", birthDate: "2012-09-10", monthlyIncome: 0, receivesAllowance: true, monthlySpent: 180, activeGoals: 1 },
  { id: "f4", name: "Julia", relation: "filho", birthDate: "2016-01-28", monthlyIncome: 0, receivesAllowance: true, monthlySpent: 95, activeGoals: 0 },
];

export const mockAllowances: AllowanceConfig[] = [
  { memberId: "f3", amount: 200, payDay: 5, sourceAccountId: "acc1", savingsPercent: 20 },
  { memberId: "f4", amount: 100, payDay: 5, sourceAccountId: "acc1", savingsPercent: 30 },
];

export const mockAllowanceExpenses: AllowanceExpense[] = [
  { id: "ae1", memberId: "f3", date: "2026-03-02", description: "Lanche na escola", category: "Lanche", amount: 15 },
  { id: "ae2", memberId: "f3", date: "2026-03-05", description: "Jogo online", category: "Jogo", amount: 30 },
  { id: "ae3", memberId: "f3", date: "2026-03-08", description: "Caderno escolar", category: "Escola", amount: 25 },
  { id: "ae4", memberId: "f3", date: "2026-03-01", description: "Figurinhas", category: "Brinquedo", amount: 20 },
  { id: "ae5", memberId: "f4", date: "2026-03-03", description: "Boneca", category: "Brinquedo", amount: 45 },
  { id: "ae6", memberId: "f4", date: "2026-03-06", description: "Sorvete", category: "Lanche", amount: 12 },
];

export const mockSplitRules: ExpenseSplitRule[] = [
  { category: "Moradia", member1Pct: 60, member2Pct: 40 },
  { category: "Alimentação", member1Pct: 50, member2Pct: 50 },
  { category: "Transporte", member1Pct: 70, member2Pct: 30 },
  { category: "Saúde", member1Pct: 50, member2Pct: 50 },
  { category: "Educação filhos", member1Pct: 50, member2Pct: 50 },
  { category: "Lazer", member1Pct: 50, member2Pct: 50 },
];

export const mockActualSpending: ActualSpending[] = [
  { category: "Moradia", member1: 2500, member2: 0 },
  { category: "Alimentação", member1: 800, member2: 850 },
  { category: "Transporte", member1: 700, member2: 280 },
  { category: "Saúde", member1: 200, member2: 150 },
  { category: "Educação filhos", member1: 600, member2: 400 },
  { category: "Lazer", member1: 400, member2: 380 },
];

export const mockEvents: FamilyEvent[] = [
  {
    id: "ev1", name: "Aniversário Pedro", type: "aniversario", date: "2026-09-10", budget: 2000, spent: 350,
    items: [
      { name: "Bolo e doces", value: 400, paid: true },
      { name: "Decoração", value: 300, paid: false },
      { name: "Presente", value: 500, paid: false },
      { name: "Lanche para convidados", value: 800, paid: false },
    ],
  },
  {
    id: "ev2", name: "Viagem férias julho", type: "viagem", date: "2026-07-15", budget: 8000, spent: 3200,
    items: [
      { name: "Passagens", value: 3200, paid: true },
      { name: "Hospedagem", value: 2800, paid: false },
      { name: "Alimentação", value: 1200, paid: false },
      { name: "Passeios", value: 800, paid: false },
    ],
  },
  {
    id: "ev3", name: "Volta às aulas 2027", type: "volta_aulas", date: "2027-01-20", budget: 3000, spent: 0,
    items: [
      { name: "Material escolar Pedro", value: 800, paid: false },
      { name: "Material escolar Julia", value: 600, paid: false },
      { name: "Uniformes", value: 1000, paid: false },
      { name: "Mochilas", value: 600, paid: false },
    ],
  },
];
