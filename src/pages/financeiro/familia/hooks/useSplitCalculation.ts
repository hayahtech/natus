import { useMemo } from "react";
import { porcentagemDe } from "@/lib/dinheiro";
import type {
  ActualSpending,
  ExpenseSplitRule,
  FamilyMember,
  SplitMethod,
} from "../types";

export interface SplitRow {
  category: string;
  total: number;
  paid1: number;
  paid2: number;
  should1: number;
  should2: number;
  diff1: number;
  diff2: number;
  rule1Pct: number;
}

export interface SplitCalculation {
  m1: FamilyMember;
  m2: FamilyMember;
  m1Pct: number;
  m2Pct: number;
  rows: SplitRow[];
  totalDiff1: number;
}

export function useSplitCalculation(
  earners: FamilyMember[],
  spending: ActualSpending[],
  rules: ExpenseSplitRule[],
  method: SplitMethod,
): SplitCalculation | null {
  return useMemo(() => {
    if (earners.length < 2) return null;
    const m1 = earners[0];
    const m2 = earners[1];

    const m1Pct =
      method === "50/50"
        ? 50
        : method === "proporcional"
          ? Math.round((m1.monthlyIncome / (m1.monthlyIncome + m2.monthlyIncome)) * 100)
          : 0;
    const m2Pct = method === "50/50" ? 50 : method === "proporcional" ? 100 - m1Pct : 0;

    const rows: SplitRow[] = spending.map((s) => {
      const total = s.member1 + s.member2;
      const rule =
        method === "personalizado"
          ? rules.find((r) => r.category === s.category)
          : { member1Pct: m1Pct, member2Pct: m2Pct };
      // A parte do 1º é arredondada ao centavo; o resto fica com o 2º: should1 + should2 = total exato.
      const should1 = porcentagemDe(total, rule?.member1Pct ?? 50);
      const should2 = total - should1;
      return {
        category: s.category,
        total,
        paid1: s.member1,
        paid2: s.member2,
        should1,
        should2,
        diff1: s.member1 - should1,
        diff2: s.member2 - should2,
        rule1Pct: rule?.member1Pct ?? 50,
      };
    });

    const totalDiff1 = rows.reduce((s, r) => s + r.diff1, 0);
    return { m1, m2, m1Pct, m2Pct, rows, totalDiff1 };
  }, [earners, method, rules, spending]);
}
