import { Plus } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { porcentagemDe } from "@/lib/dinheiro";
import { fmt, fmtInteiro } from "@/lib/format";
import type { AllowanceConfig, AllowanceExpense, FamilyMember } from "../types";
import { AllowancePanel } from "./AllowancePanel";

interface Props {
  children: FamilyMember[];
  allowances: AllowanceConfig[];
  expenses: AllowanceExpense[];
  onAddExpense: () => void;
  onConfigure: (childId: string) => void;
}

export function MesadaTab({ children, allowances, expenses, onAddExpense, onConfigure }: Props) {
  if (children.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          Nenhum filho cadastrado. Adicione um membro com relação "Filho(a)".
        </CardContent>
      </Card>
    );
  }

  const chartData = children.map((c) => {
    const cfg = allowances.find((a) => a.memberId === c.id);
    const spent = expenses.filter((e) => e.memberId === c.id).reduce((s, e) => s + e.amount, 0);
    const saved = cfg ? porcentagemDe(cfg.amount, cfg.savingsPercent) : 0;
    return {
      name: c.name,
      Gasto: spent,
      Guardado: saved,
      Disponível: Math.max(0, (cfg?.amount || 0) - spent - saved),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Mesadas dos Filhos</h2>
        <Button variant="outline" size="sm" onClick={onAddExpense}>
          <Plus className="h-4 w-4 mr-1" /> Registrar gasto
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {children.map((child) => {
          const config = allowances.find((a) => a.memberId === child.id);
          if (!config) {
            return (
              <Card key={child.id}>
                <CardContent className="pt-5 text-center">
                  <p className="text-sm text-muted-foreground">{child.name} não tem mesada configurada</p>
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => onConfigure(child.id)}>
                    Configurar mesada
                  </Button>
                </CardContent>
              </Card>
            );
          }
          const memberExpenses = expenses.filter((e) => e.memberId === child.id);
          return (
            <AllowancePanel key={child.id} member={child} config={config} expenses={memberExpenses} />
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Resumo das Mesadas</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" fontSize={12} stroke="hsl(var(--muted-foreground))" />
              <YAxis tickFormatter={(v: number) => fmtInteiro(v)} fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Legend />
              <Bar dataKey="Gasto" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Guardado" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Disponível" fill="hsl(var(--muted-foreground) / 0.3)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
