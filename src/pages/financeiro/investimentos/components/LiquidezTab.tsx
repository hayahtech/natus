import { differenceInMonths, format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fmt } from "@/lib/format";
import type { Investment } from "../types";

interface Props {
  investments: Investment[];
  totalCurrent: number;
  liquidDaily: number;
  liquid30: number;
  liquidYear: number;
}

export function LiquidezTab({ investments, totalCurrent, liquidDaily, liquid30, liquidYear }: Props) {
  const upcomingMaturities = investments
    .filter((i) => {
      if (!i.maturity_date) return false;
      const months = differenceInMonths(parseISO(i.maturity_date), new Date());
      return months >= 0 && months <= 12;
    })
    .sort((a, b) => a.maturity_date!.localeCompare(b.maturity_date!));

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground mb-1">Disponível hoje</p>
            <p className="text-2xl font-bold text-primary">{fmt(liquidDaily)}</p>
            <p className="text-xs text-muted-foreground">
              {((liquidDaily / totalCurrent) * 100).toFixed(0)}% da carteira
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground mb-1">Disponível em 30 dias</p>
            <p className="text-2xl font-bold text-foreground">{fmt(liquid30)}</p>
            <p className="text-xs text-muted-foreground">
              {((liquid30 / totalCurrent) * 100).toFixed(0)}% da carteira
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground mb-1">Disponível em 1 ano</p>
            <p className="text-2xl font-bold text-foreground">{fmt(liquidYear)}</p>
            <p className="text-xs text-muted-foreground">
              {((liquidYear / totalCurrent) * 100).toFixed(0)}% da carteira
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Vencimentos nos Próximos 12 Meses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {upcomingMaturities.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium text-foreground">{inv.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {inv.institution} • {inv.liquidity}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-foreground">{fmt(inv.current_value)}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(parseISO(inv.maturity_date!), "dd/MM/yyyy")}
                  </p>
                </div>
              </div>
            ))}
            {upcomingMaturities.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum vencimento nos próximos 12 meses
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
