import { format, parseISO } from "date-fns";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { porcentagemDe } from "@/lib/dinheiro";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  CHILD_CATEGORIES,
  PIE_COLORS,
  type AllowanceConfig,
  type AllowanceExpense,
  type FamilyMember,
} from "../types";

interface Props {
  member: FamilyMember;
  config: AllowanceConfig;
  expenses: AllowanceExpense[];
}

export function AllowancePanel({ member, config, expenses }: Props) {
  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const savings = porcentagemDe(config.amount, config.savingsPercent);
  const available = config.amount - totalSpent - savings;
  const savedPct = config.amount > 0 ? Math.round((savings / config.amount) * 100) : 0;

  const byCategory = CHILD_CATEGORIES.map((cat) => ({
    name: cat,
    value: expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
  })).filter((c) => c.value > 0);

  const pieData = [
    { name: "Gasto", value: totalSpent },
    { name: "Guardado", value: savings },
    ...(available > 0 ? [{ name: "Disponível", value: available }] : []),
  ];

  const monthsSaved = savings > 0 ? Math.ceil(50000 / savings) /* meta de R$ 500, em centavos */ : 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-accent/20 flex items-center justify-center text-sm font-bold text-accent-foreground">
            {member.name.charAt(0)}
          </div>
          <div>
            <CardTitle className="text-base">{member.name}</CardTitle>
            <CardDescription>
              Mesada: {fmt(config.amount)}/mês • Dia {config.payDay}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-lg bg-primary/10">
            <p className="text-xs text-muted-foreground">Disponível</p>
            <p className={cn("text-sm font-bold", available >= 0 ? "text-primary" : "text-destructive")}>
              {fmt(available)}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-destructive/10">
            <p className="text-xs text-muted-foreground">Gasto</p>
            <p className="text-sm font-bold text-destructive">{fmt(totalSpent)}</p>
          </div>
          <div className="p-2 rounded-lg bg-accent/10">
            <p className="text-xs text-muted-foreground">Guardado</p>
            <p className="text-sm font-bold text-accent-foreground">{fmt(savings)}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ResponsiveContainer width={100} height={100}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={25} outerRadius={42} dataKey="value" stroke="none">
                {pieData.map((_, i) => (
                  <Cell key={i} fill={[PIE_COLORS[3], PIE_COLORS[0], "hsl(var(--muted))"][i]} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => fmt(v)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex-1 space-y-1">
            {byCategory.map((c) => (
              <div key={c.name} className="flex justify-between text-xs">
                <span className="text-muted-foreground">{c.name}</span>
                <span className="font-medium text-foreground">{fmt(c.value)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
          <p className="text-sm font-medium text-foreground">
            {savedPct >= 20 ? "🎉" : "💪"} {member.name} guardou {savedPct}% da mesada este mês!
          </p>
          {monthsSaved > 0 && (
            <p className="text-xs text-muted-foreground mt-1">
              Guardando assim, em {monthsSaved} meses terá {fmt(savings * monthsSaved)}
            </p>
          )}
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Últimos gastos</p>
          {expenses.slice(0, 4).map((e) => (
            <div
              key={e.id}
              className="flex justify-between text-xs py-1.5 border-b border-border/50 last:border-0"
            >
              <div>
                <span className="text-foreground">{e.description}</span>
                <span className="text-muted-foreground ml-2">{format(parseISO(e.date), "dd/MM")}</span>
              </div>
              <span className="font-medium text-foreground">{fmt(e.amount)}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
