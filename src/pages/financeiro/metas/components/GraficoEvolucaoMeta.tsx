import { fmt, fmtCompacto } from "@/lib/format";
import { arredondar } from "@/lib/dinheiro";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, differenceInMonths, addMonths, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import type { MetaFinanceira } from "@/data/metas-config";

export function GraficoEvolucaoMeta({ meta }: { meta: MetaFinanceira }) {
  const chartData: { month: string; guardado: number; ideal: number }[] = [];
  const startDate = parseISO(meta.created_at);
  const endDate = meta.target_date ? parseISO(meta.target_date) : addMonths(new Date(), 6);
  let accumulated = 0;
  const totalMonths = differenceInMonths(endDate, startDate) || 12;
  const idealMonthly = meta.target_amount / totalMonths;
  for (let i = 0; i <= totalMonths; i++) {
    const d = addMonths(startDate, i);
    const monthStr = format(d, "MMM/yy", { locale: ptBR });
    const monthAportes = meta.aportes.filter(a => {
      const ad = parseISO(a.date);
      return ad.getMonth() === d.getMonth() && ad.getFullYear() === d.getFullYear();
    }).reduce((s, a) => s + a.amount, 0);
    accumulated += monthAportes;
    chartData.push({
      month: monthStr,
      guardado: accumulated,
      ideal: arredondar(Math.min(idealMonthly * (i + 1), meta.target_amount)),
    });
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Evolução da Meta</CardTitle></CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={380}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
            <YAxis tickFormatter={v => fmtCompacto(v)} width={72} fontSize={11} stroke="hsl(var(--muted-foreground))" />
            <Tooltip formatter={(v: number) => fmt(v)} />
            <Area type="monotone" dataKey="guardado" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.2)" strokeWidth={2} name="Guardado" />
            <Line type="monotone" dataKey="ideal" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" strokeWidth={1.5} dot={false} name="Caminho ideal" />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
