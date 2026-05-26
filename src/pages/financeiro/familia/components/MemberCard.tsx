import { differenceInYears, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { fmt } from "@/lib/format";
import { RELATION_LABELS, type FamilyMember } from "../types";

export function MemberCard({ m }: { m: FamilyMember }) {
  const age = differenceInYears(new Date(), parseISO(m.birthDate));
  const incomeUsed = m.monthlyIncome > 0 ? Math.round((m.monthlySpent / m.monthlyIncome) * 100) : 0;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-5">
        <div className="flex items-start gap-3">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-lg font-bold text-primary shrink-0">
            {m.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-foreground truncate">{m.name}</p>
              <Badge variant="secondary" className="text-xs">{RELATION_LABELS[m.relation]}</Badge>
              {m.receivesAllowance && (
                <Badge className="text-xs bg-accent/20 text-accent-foreground">Mesada</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{age} anos</p>
            {m.monthlyIncome > 0 && (
              <div className="mt-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Renda: {fmt(m.monthlyIncome)}</span>
                  <span className="text-muted-foreground">{incomeUsed}% comprometida</span>
                </div>
                <Progress value={Math.min(incomeUsed, 100)} className="h-1.5" />
              </div>
            )}
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              <span>Gastos: {fmt(m.monthlySpent)}</span>
              {m.activeGoals > 0 && <span>🎯 {m.activeGoals} metas</span>}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
