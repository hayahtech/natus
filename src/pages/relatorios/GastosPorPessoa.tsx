import { fmt, fmtCompacto, capitalizarPrimeira } from "@/lib/format";
import { useState, useMemo } from "react";
import { useProfile } from "@/contexts/ProfileContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { Download, User } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { useTransacoes } from "@/hooks/useTransacoes";
import { usePessoas } from "@/hooks/usePessoas";
import { RELATION_LABELS } from "@/pages/financeiro/familia/types";
import { exportarTransacoesCSV } from "@/lib/export";
import type { Transacao } from "@/types/financeiro";

// Lançamentos reais por dono; "Casal" agrupa o que não tem dono individual
interface PersonTransaction {
  id: string;
  date: string;
  description: string;
  category: string;
  type: "gasto" | "receita";
  amount: number;
  personId: string;
  original: Transacao;
}

interface Person {
  id: string;
  name: string;
  role: string;
}

const CASAL = "casal";

function ultimos12Meses() {
  const hoje = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const valor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return { valor, rotulo: d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) };
  });
}

const PIE_COLORS = ["hsl(var(--chart-4))", "hsl(var(--chart-1))", "hsl(var(--chart-3))", "hsl(var(--destructive))", "hsl(var(--chart-2))", "hsl(var(--info))", "hsl(var(--chart-5))"];

export default function GastosPorPessoa() {
  const { isEmpresarial } = useProfile();
  const [selectedPerson, setSelectedPerson] = useState("all");
  const meses = useMemo(ultimos12Meses, []);
  const [period, setPeriod] = useState(meses[0].valor);
  const { data: transacoes = [] } = useTransacoes();
  const { pessoas } = usePessoas();

  const people: Person[] = useMemo(
    () => [
      ...pessoas.map(p => ({ id: p.id, name: p.name, role: RELATION_LABELS[p.relation] ?? "Membro" })),
      { id: CASAL, name: "Casal", role: "Sem dono individual" },
    ],
    [pessoas],
  );

  const allTransactions: PersonTransaction[] = useMemo(
    () => transacoes
      .filter(t => t.tipo !== "transferencia")
      .map(t => ({
        id: t.id, date: t.data, description: t.descricao, category: t.categoria,
        type: t.tipo === "receita" ? "receita" as const : "gasto" as const,
        amount: t.valor, personId: t.pessoaId ?? CASAL, original: t,
      })),
    [transacoes],
  );

  const filtered = useMemo(() => {
    let list = allTransactions.filter(t => t.date.startsWith(period));
    if (selectedPerson !== "all") list = list.filter(t => t.personId === selectedPerson);
    return list;
  }, [allTransactions, selectedPerson, period]);

  const totalGasto = filtered.filter(t => t.type === "gasto").reduce((s, t) => s + t.amount, 0);
  const totalReceita = filtered.filter(t => t.type === "receita").reduce((s, t) => s + t.amount, 0);
  const saldo = totalReceita - totalGasto;

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    filtered.filter(t => t.type === "gasto").forEach(t => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [filtered]);

  // Comparative bar chart: all people
  const byPerson = useMemo(() => {
    return people.map(p => {
      const txns = allTransactions.filter(t => t.personId === p.id && t.date.startsWith(period) && t.type === "gasto");
      return { name: p.name, total: txns.reduce((s, t) => s + t.amount, 0) };
    }).filter(p => p.total > 0).sort((a, b) => b.total - a.total);
  }, [people, allTransactions, period]);

  return (
    <div className="space-y-6 font-relatorio">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gastos & Receitas por Pessoa</h1>
          <p className="text-muted-foreground">Rastreamento financeiro por membro</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => {
          if (filtered.length === 0) { toast({ title: "Nada para exportar neste período" }); return; }
          exportarTransacoesCSV(filtered.map(t => t.original), `prestacao-de-contas-${period}.csv`);
        }}>
          <Download className="h-4 w-4" /> Exportar prestação de contas (CSV)
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={selectedPerson} onValueChange={setSelectedPerson}>
          <SelectTrigger aria-label="Filtrar por membro" className="w-48"><User className="h-3.5 w-3.5 mr-2" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os membros</SelectItem>
            {people.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.role})</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger aria-label="Período" className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {meses.map(m => <SelectItem key={m.valor} value={m.valor}>{capitalizarPrimeira(m.rotulo)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <HeroCard
        variant="fuchsia-purple"
        label="Total gasto no período"
        value={fmt(totalGasto)}
        badges={[
          `Receitas: ${fmt(totalReceita)}`,
          `Saldo: ${fmt(saldo)}`,
          `${filtered.length} lançamento${filtered.length !== 1 ? "s" : ""}`,
        ]}
      />

      <div className="grid md:grid-cols-2 gap-4">
        {/* Pie chart by category */}
        <Card>
          <CardHeader><CardTitle className="text-base">Gastos por Categoria</CardTitle></CardHeader>
          <CardContent>
            {byCategory.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={byCategory} cx="50%" cy="50%" innerRadius={40} outerRadius={75} dataKey="value" stroke="none">
                      {byCategory.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmt(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-3 justify-center mt-2">
                  {byCategory.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-foreground">{d.name}: {fmt(d.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-center text-muted-foreground py-8">Sem dados para o período.</p>
            )}
          </CardContent>
        </Card>

        {/* Comparative bars */}
        <Card>
          <CardHeader><CardTitle className="text-base">Comparativo por Membro</CardTitle><CardDescription>Gastos do mês por pessoa</CardDescription></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byPerson} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tickFormatter={v => fmtCompacto(v)} fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <YAxis type="category" dataKey="name" fontSize={12} stroke="hsl(var(--muted-foreground))" width={60} />
                <Tooltip formatter={(v: number) => fmt(v)} />
                <Bar dataKey="total" name="Gasto" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Transactions table */}
      <Card>
        <CardHeader><CardTitle className="text-base">Lançamentos</CardTitle></CardHeader>
        <CardContent>
          <ul className="md:hidden space-y-2">
            {filtered.map(t => {
              const person = people.find(p => p.id === t.personId);
              return (
                <li key={t.id} className="rounded-lg border border-border/70 bg-card p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground break-words">{t.description}</p>
                      <p className="text-xs text-muted-foreground">{t.date.split("-").reverse().join("/")}{person?.name ? ` · ${person.name}` : ""}</p>
                    </div>
                    <p className={cn("font-medium whitespace-nowrap font-mono-numbers", t.type === "receita" ? "text-primary" : "text-foreground")}>{fmt(t.amount)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="text-xs">{t.category}</Badge>
                    {t.type === "gasto"
                      ? <Badge variant="destructive" className="text-xs">Gasto</Badge>
                      : <Badge className="text-xs bg-primary/10 text-primary border-primary/20">Receita</Badge>
                    }
                  </div>
                </li>
              );
            })}
          </ul>
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Pessoa</TableHead>
                <TableHead className="text-center">Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(t => {
                const person = people.find(p => p.id === t.personId);
                return (
                  <TableRow key={t.id}>
                    <TableCell className="text-sm">{t.date.split("-").reverse().join("/")}</TableCell>
                    <TableCell className="font-medium text-sm">{t.description}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{t.category}</Badge></TableCell>
                    <TableCell className="text-sm">{person?.name}</TableCell>
                    <TableCell className="text-center">
                      {t.type === "gasto"
                        ? <Badge variant="destructive" className="text-xs">Gasto</Badge>
                        : <Badge className="text-xs bg-primary/10 text-primary border-primary/20">Receita</Badge>
                      }
                    </TableCell>
                    <TableCell className={cn("text-right font-medium", t.type === "receita" ? "text-primary" : "text-foreground")}>{fmt(t.amount)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
