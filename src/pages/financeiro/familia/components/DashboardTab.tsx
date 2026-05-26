import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HeroCard } from "@/components/HeroCard";
import { fmt } from "@/lib/format";
import { PIE_COLORS, type FamilyMember } from "../types";
import { MemberCard } from "./MemberCard";

interface Props {
  members: FamilyMember[];
  earners: FamilyMember[];
  children: FamilyMember[];
  totalIncome: number;
  totalSpent: number;
}

export function DashboardTab({ members, earners, children, totalIncome, totalSpent }: Props) {
  const balance = totalIncome - totalSpent;

  return (
    <div className="space-y-6">
      <HeroCard
        variant="cyan-sky"
        label="Renda familiar total"
        value={fmt(totalIncome)}
        badges={[
          `Despesas: ${fmt(totalSpent)}`,
          `${balance >= 0 ? "Sobra" : "Déficit"}: ${fmt(Math.abs(balance))}`,
          `${members.length} membro${members.length !== 1 ? "s" : ""} • ${earners.length} renda${earners.length !== 1 ? "s" : ""} • ${children.length} filho${children.length !== 1 ? "s" : ""}`,
        ]}
      />

      <div>
        <h2 className="text-lg font-semibold text-foreground mb-3">Membros da Família</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {members.map((m) => (
            <MemberCard key={m.id} m={m} />
          ))}
        </div>
      </div>

      {earners.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Distribuição da Renda Familiar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center gap-8">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie
                    data={earners.map((e) => ({ name: e.name, value: e.monthlyIncome }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    dataKey="value"
                    stroke="none"
                  >
                    {earners.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {earners.map((e, i) => (
                  <div key={e.id} className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full" style={{ background: PIE_COLORS[i] }} />
                    <span className="text-sm text-foreground">
                      {e.name}: {fmt(e.monthlyIncome)} ({Math.round((e.monthlyIncome / totalIncome) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
