import { useMemo } from "react";
import { differenceInMonths, parseISO } from "date-fns";
import { CLASSES, type Investment } from "../types";

export interface CompositionEntry {
  name: string;
  value: number;
  pct: number;
}

export interface RankedInvestment extends Investment {
  returnPct: number;
}

export interface InvestmentMetrics {
  totalApplied: number;
  totalCurrent: number;
  totalReturn: number;
  totalReturnPct: number;
  monthReturn: number;
  yearReturn: number;
  compositionData: CompositionEntry[];
  liquidDaily: number;
  liquid30: number;
  liquidYear: number;
  ranked: RankedInvestment[];
  monthlyAporte: number;
}

export function useInvestmentMetrics(investments: Investment[]): InvestmentMetrics {
  return useMemo(() => {
    const totalApplied = investments.reduce((s, i) => s + i.applied_value, 0);
    const totalCurrent = investments.reduce((s, i) => s + i.current_value, 0);
    const totalReturn = totalCurrent - totalApplied;
    const totalReturnPct = totalApplied > 0 ? (totalReturn / totalApplied) * 100 : 0;
    // Sem histórico de cotas não dá para separar o retorno do mês/ano: fica 0 até existir esse dado
    const monthReturn = 0;
    const yearReturn = 0;

    const compositionData: CompositionEntry[] = Object.keys(CLASSES)
      .map((cls) => {
        const total = investments
          .filter((i) => i.classe === cls)
          .reduce((s, i) => s + i.current_value, 0);
        return {
          name: cls,
          value: total,
          pct: totalCurrent > 0 ? (total / totalCurrent) * 100 : 0,
        };
      })
      .filter((d) => d.value > 0);

    const liquidDaily = investments
      .filter((i) => i.liquidity === "Diária" || i.liquidity === "D+1")
      .reduce((s, i) => s + i.current_value, 0);
    const liquid30 = investments
      .filter((i) => ["Diária", "D+1", "D+30"].includes(i.liquidity))
      .reduce((s, i) => s + i.current_value, 0);
    const liquidYear = investments
      .filter((i) => {
        if (!i.maturity_date) return true;
        return differenceInMonths(parseISO(i.maturity_date), new Date()) <= 12;
      })
      .reduce((s, i) => s + i.current_value, 0);

    const ranked: RankedInvestment[] = [...investments]
      .map((i) => ({
        ...i,
        returnPct: i.applied_value > 0 ? ((i.current_value - i.applied_value) / i.applied_value) * 100 : 0,
      }))
      .sort((a, b) => b.returnPct - a.returnPct);

    const monthlyAporte = investments
      .filter((i) => i.auto_aporte)
      .reduce((s, i) => s + i.aporte_monthly, 0);

    return {
      totalApplied,
      totalCurrent,
      totalReturn,
      totalReturnPct,
      monthReturn,
      yearReturn,
      compositionData,
      liquidDaily,
      liquid30,
      liquidYear,
      ranked,
      monthlyAporte,
    };
  }, [investments]);
}
