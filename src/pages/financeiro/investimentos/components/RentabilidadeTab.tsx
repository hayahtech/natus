import { differenceInMonths, parseISO } from "date-fns";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fmt, fmtCompacto } from "@/lib/format";
import type { RankedInvestment } from "../hooks/useInvestmentMetrics";
import { fmtPct } from "../types";

interface Props {
  ranked: RankedInvestment[];
  totalCurrent: number;
  monthlyAporte: number;
}

export function RentabilidadeTab({ ranked, totalCurrent, monthlyAporte }: Props) {
  const projData = (() => {
    const arr: { month: string; valor: number }[] = [];
    // Valores em centavos; dentro do laço roda em número comum e só o que sai (arredondado) é guardado.
    let balance = totalCurrent;
    const monthlyRate = Math.pow(1.1, 1 / 12) - 1;
    for (let i = 0; i <= 60; i += 6) {
      arr.push({ month: i === 0 ? "Hoje" : `+${i}m`, valor: Math.round(balance) });
      for (let j = 0; j < 6; j++) {
        balance = balance * (1 + monthlyRate) + monthlyAporte;
      }
    }
    return arr;
  })();

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-primary">🏆 Melhores desempenhos</CardTitle>
          </CardHeader>
          <CardContent>
            {ranked.slice(0, 3).map((inv, idx) => (
              <div key={inv.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-muted-foreground">#{idx + 1}</span>
                  <div>
                    <p className="text-sm font-medium text-foreground">{inv.name}</p>
                    <p className="text-xs text-muted-foreground">{inv.subclasse}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-primary">
                  <ArrowUpRight className="h-4 w-4" />
                  <span className="font-semibold">{fmtPct(inv.returnPct)}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-destructive">📉 Piores desempenhos</CardTitle>
          </CardHeader>
          <CardContent>
            {ranked
              .slice(-3)
              .reverse()
              .map((inv) => (
                <div key={inv.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{inv.name}</p>
                    <p className="text-xs text-muted-foreground">{inv.subclasse}</p>
                  </div>
                  <div
                    className="flex items-center gap-1"
                    style={{
                      color: inv.returnPct >= 0 ? "hsl(var(--primary))" : "hsl(var(--destructive))",
                    }}
                  >
                    {inv.returnPct >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    <span className="font-semibold">{fmtPct(inv.returnPct)}</span>
                  </div>
                </div>
              ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rentabilidade por Investimento vs CDI (9,5% a.a.)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={380}>
            <BarChart
              data={ranked.map((i) => ({
                name: i.name.length > 20 ? i.name.substring(0, 20) + "…" : i.name,
                rentabilidade: i.returnPct,
                cdi: 9.5 * (differenceInMonths(new Date(), parseISO(i.applied_date)) / 12),
              }))}
              layout="vertical"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" tickFormatter={(v) => `${v.toFixed(0)}%`} fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis type="category" dataKey="name" width={150} fontSize={10} stroke="hsl(var(--muted-foreground))" />
              <Tooltip formatter={(v: number) => `${v.toFixed(2)}%`} />
              <Legend />
              <Bar dataKey="rentabilidade" name="Rentabilidade" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              <Bar dataKey="cdi" name="CDI proporcional" fill="hsl(var(--muted-foreground) / 0.3)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Projeção de Crescimento</CardTitle>
          <CardDescription>
            Mantendo aportes atuais ({fmt(monthlyAporte)}/mês) a 10% a.a.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={projData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis
                tickFormatter={(v: number) => fmtCompacto(v)}
                fontSize={11}
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Line type="monotone" dataKey="valor" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} name="Projeção" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
