import { fmt } from "@/lib/format";
import { arredondar } from "@/lib/dinheiro";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PiggyBank, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import type { MetaFinanceira } from "@/data/metas-config";

interface Props {
  emergencyMeta: MetaFinanceira | undefined;
  averageMonthlyExpenses: number;
  idealReserve: number;
  reserveMonths: number;
}

export function ReservaEmergencia({ emergencyMeta, averageMonthlyExpenses, idealReserve, reserveMonths }: Props) {
  return (
    <Card className="border-2" style={{ borderColor: reserveMonths >= 6 ? "hsl(var(--primary))" : reserveMonths >= 3 ? "hsl(var(--warning))" : "hsl(var(--destructive))" }}>
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl" style={{ background: reserveMonths >= 6 ? "hsl(var(--primary) / 0.1)" : reserveMonths >= 3 ? "hsl(var(--warning) / 0.1)" : "hsl(var(--destructive) / 0.1)" }}>
            <PiggyBank className="h-8 w-8" style={{ color: reserveMonths >= 6 ? "hsl(var(--primary))" : reserveMonths >= 3 ? "hsl(var(--warning))" : "hsl(var(--destructive))" }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h3 className="font-semibold text-lg text-foreground">Reserva de Emergência</h3>
              {reserveMonths >= 6 ? (
                <Badge className="bg-primary text-primary-foreground gap-1"><CheckCircle className="h-3 w-3" /> Reserva OK</Badge>
              ) : reserveMonths >= 3 ? (
                <Badge className="bg-warning text-warning-foreground gap-1"><AlertTriangle className="h-3 w-3" /> Parcial ({reserveMonths} meses)</Badge>
              ) : (
                <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" /> Sem reserva</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Despesas mensais médias: {fmt(averageMonthlyExpenses)} • Reserva ideal (6 meses): {fmt(idealReserve)}
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <div className="flex-1">
                <Progress value={(emergencyMeta?.current_amount || 0) / idealReserve * 100} className="h-3" />
              </div>
              <span className="font-semibold text-foreground sm:whitespace-nowrap">
                {fmt(emergencyMeta?.current_amount || 0)} / {fmt(idealReserve)}
              </span>
            </div>
            {emergencyMeta && emergencyMeta.current_amount < idealReserve && (
              <p className="text-xs text-muted-foreground mt-2">
                Faltam {fmt(idealReserve - emergencyMeta.current_amount)} • Sugestão: {fmt(arredondar((idealReserve - emergencyMeta.current_amount) / 6))}/mês por 6 meses
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
