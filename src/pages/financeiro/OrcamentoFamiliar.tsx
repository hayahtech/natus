import { fmt, fmtCompacto, capitalizarPrimeira } from "@/lib/format";
import { arredondar, porcentagemDe, lerCentavos, centavosParaCampo } from "@/lib/dinheiro";
import { useRegistros } from "@/hooks/useRegistros";
import { useTransacoes } from "@/hooks/useTransacoes";
import { blocoDe, ICONE_BLOCO } from "@/lib/categorias";
import { anoMes, mediaMensal, resumoDoMes, situacaoDoOrcamento, ultimosMeses } from "@/lib/painel";
import type { Transacao } from "@/types/financeiro";
import { useState, useMemo, useEffect, useRef } from "react";
import { useProfile } from "@/contexts/ProfileContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from "recharts";
import { Home, PartyPopper, PiggyBank, AlertTriangle, CheckCircle2, Edit2, Users } from "lucide-react";

// ─── Types & Mock Data ───
interface FamilyMember {
  id: string;
  name: string;
  contribution: number; // mensal, centavos
  contributionPct: number;
}

interface BudgetCategory {
  id: string;
  name: string;
  block: "necessidades" | "desejos" | "poupanca";
  /** centavos */
  budgeted: number;
  /** centavos */
  spent: number;
  icon: string;
}

type BudgetMethod = "50-30-20" | "base-zero" | "personalizado";
const METODOS: BudgetMethod[] = ["50-30-20", "base-zero", "personalizado"];

/** Item único gravado em natus_registros (tipo "orcamento"). */
interface OrcamentoSalvo {
  id: string;
  /** centavos; null = usar a renda média calculada */
  rendaCentavos: number | null;
  metodo: string;
}

/** Gasto por categoria no mês; o "orçado" de referência é a média dos 3 meses anteriores. */
function categoriasDoMes(txs: Transacao[], hoje: Date): BudgetCategory[] {
  const mes = anoMes(hoje);
  const anteriores = ultimosMeses(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1), 3);
  const gasto = new Map<string, number>();
  const ref = new Map<string, number>();
  for (const t of txs) {
    if (t.tipo !== "despesa") continue;
    if (t.data.startsWith(mes)) gasto.set(t.categoria, (gasto.get(t.categoria) ?? 0) + t.valor);
    else if (anteriores.some((m) => t.data.startsWith(m))) ref.set(t.categoria, (ref.get(t.categoria) ?? 0) + t.valor / 3);
  }
  const nomes = new Set([...gasto.keys(), ...ref.keys()]);
  return [...nomes].map((name) => {
    const block = blocoDe(name);
    return { id: name, name, block, budgeted: arredondar(ref.get(name) ?? 0), spent: gasto.get(name) ?? 0, icon: ICONE_BLOCO[block] };
  }).sort((a, b) => b.spent - a.spent);
}

/** Últimos 12 meses: gasto real e, como referência, a média dos 3 meses anteriores a cada um. */
function historico(txs: Transacao[], hoje: Date) {
  return ultimosMeses(hoje, 12).map((mes) => {
    const [y, m] = mes.split("-").map(Number);
    const ref = ultimosMeses(new Date(y, m - 2, 1), 3).reduce((s, x) => s + resumoDoMes(txs, x).despesas, 0) / 3;
    const rotulo = new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    return { month: `${rotulo.charAt(0).toUpperCase()}${rotulo.slice(1)}/${String(y).slice(2)}`, orcado: arredondar(ref), gasto: resumoDoMes(txs, mes).despesas };
  });
}

export default function OrcamentoFamiliar() {
  const { isEmpresarial } = useProfile();
  const { data: txs = [] } = useTransacoes();
  const hoje = new Date();
  const rendaMedia = mediaMensal(txs, hoje).receitas;
  const [incomeEditada, setIncome] = useState<number | null>(null);
  const income = incomeEditada ?? rendaMedia;
  const [method, setMethod] = useState<BudgetMethod>("50-30-20");
  const orcamento = useRegistros<OrcamentoSalvo>("orcamento");
  const salvo = orcamento.itens[0];
  const carregouSalvo = useRef(false);
  // Quando a consulta termina, o que estava gravado vira o estado inicial (uma vez só).
  useEffect(() => {
    if (!orcamento.isSuccess || carregouSalvo.current) return;
    carregouSalvo.current = true;
    if (!salvo) return;
    setIncome(salvo.rendaCentavos);
    if (METODOS.includes(salvo.metodo as BudgetMethod)) setMethod(salvo.metodo as BudgetMethod);
  }, [orcamento.isSuccess, salvo]);

  async function gravar(rendaCentavos: number | null, metodo: BudgetMethod) {
    try {
      if (salvo) await orcamento.atualizar.mutateAsync({ id: salvo.id, rendaCentavos, metodo });
      else await orcamento.criar.mutateAsync({ rendaCentavos, metodo });
    } catch (e) {
      toast({ title: "Não foi possível salvar o orçamento", description: (e as Error).message, variant: "destructive" });
    }
  }
  const categories = useMemo(() => categoriasDoMes(txs, new Date()), [txs]);
  const members: FamilyMember[] = [];
  const historicoReal = useMemo(() => historico(txs, new Date()), [txs]);
  const [showByMember, setShowByMember] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string>("all");
  const [editingIncome, setEditingIncome] = useState(false);
  const [tempIncome, setTempIncome] = useState("");
  const [selectedYear, setSelectedYear] = useState<string>("Todos");

  const getHistoryYear = (month: string) => parseInt("20" + month.split("/")[1]);
  const availableYears = useMemo(
    () => Array.from(new Set(historicoReal.map(h => getHistoryYear(h.month)))).sort(),
    [historicoReal]
  );
  const filteredHistory = useMemo(
    () => selectedYear === "Todos"
      ? historicoReal
      : historicoReal.filter(h => getHistoryYear(h.month) === parseInt(selectedYear)),
    [selectedYear, historicoReal]
  );

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Home className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold text-foreground">Orçamento Familiar</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Disponível apenas no perfil Pessoal. Alterne seu perfil para acessar.
        </p>
      </div>
    );
  }

  const blocks = {
    necessidades: { label: "Necessidades", pct: 50, icon: <Home className="h-5 w-5" />, emoji: "🏠", color: "var(--primary)" },
    desejos: { label: "Desejos", pct: 30, icon: <PartyPopper className="h-5 w-5" />, emoji: "🎉", color: "var(--info)" },
    poupanca: { label: "Poupança", pct: 20, icon: <PiggyBank className="h-5 w-5" />, emoji: "💰", color: "var(--accent)" },
  };

  const totalBudgeted = categories.reduce((s, c) => s + c.budgeted, 0);
  const totalSpent = categories.reduce((s, c) => s + c.spent, 0);
  const freeBalance = income - totalSpent;

  const overBudget = categories.filter(c => c.spent > c.budgeted);
  const underBudget = categories.filter(c => c.budgeted > 0 && c.spent / c.budgeted < 0.7);
  const situacaoTotal = situacaoDoOrcamento(totalBudgeted, totalSpent);
  const poupancaOrcada = categories.filter(c => c.block === "poupanca").reduce((s, c) => s + c.budgeted, 0);
  const poupancaGuardada = categories.filter(c => c.block === "poupanca").reduce((s, c) => s + c.spent, 0);

  const getBarColor = (spent: number, budgeted: number) => {
    if (budgeted === 0) return "hsl(var(--muted-foreground))";
    const pct = spent / budgeted;
    if (pct > 1) return "hsl(var(--destructive))";
    if (pct > 0.8) return "hsl(var(--warning))";
    return "hsl(var(--primary))";
  };

  const memberFactor = (memberId: string) => {
    if (memberId === "all") return 1;
    const m = members.find(mm => mm.id === memberId);
    return m ? m.contributionPct / 100 : 1;
  };

  const factor = memberFactor(selectedMember);
  // Mesmo cálculo para a tabela (md+) e para os cartões (celular)
  const linhasCategoria = categories.map(cat => {
    const spent = arredondar(cat.spent * factor);
    const remaining = cat.budgeted - spent;
    const pct = cat.budgeted > 0 ? Math.round((spent / cat.budgeted) * 100) : 0;
    return { cat, spent, remaining, pct };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Orçamento Familiar</h1>
          <p className="text-muted-foreground">{capitalizarPrimeira(hoje.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }))}</p>
        </div>
        {/* Divisão por membro só aparece quando houver de quem dividir (hoje não há fonte de contribuição por membro). */}
        {members.length > 1 && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <Label className="text-sm">Por membro</Label>
              <Switch checked={showByMember} onCheckedChange={setShowByMember} />
            </div>
            {showByMember && (
              <Select value={selectedMember} onValueChange={setSelectedMember}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {members.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </div>
        )}
      </div>

      {/* Income & Method */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="bg-gradient-to-br from-primary via-[hsl(var(--chart-2))] to-[hsl(var(--chart-5))] border-none shadow-lg">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-primary-foreground/80">Renda familiar total</p>
              <Button variant="ghost" size="icon" aria-label="Editar renda familiar" className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/20" onClick={() => { setEditingIncome(true); setTempIncome(centavosParaCampo(income)); }}>
                <Edit2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <p className="text-3xl font-bold text-primary-foreground">{fmt(income)}</p>
            {members.length > 1 && (
              <div className="flex gap-3 mt-2">
                {members.map(m => (
                  <Badge key={m.id} variant="secondary" className="text-xs">{m.name}: {fmt(m.contribution)} ({m.contributionPct}%)</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground mb-2">Método de orçamento</p>
            <Select value={method} onValueChange={v => { setMethod(v as BudgetMethod); void gravar(incomeEditada, v as BudgetMethod); }}>
              <SelectTrigger aria-label="Método de orçamento"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="50-30-20">50/30/20 (Necessidades/Desejos/Poupança)</SelectItem>
                <SelectItem value="base-zero">Orçamento base zero</SelectItem>
                <SelectItem value="personalizado">Personalizado</SelectItem>
              </SelectContent>
            </Select>
            {method === "50-30-20" && (
              <p className="text-xs text-muted-foreground mt-2">
                50% para necessidades básicas, 30% para desejos e 20% para poupança e investimentos.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 50/30/20 Blocks */}
      {method === "50-30-20" && (
        <>
          <div className="grid md:grid-cols-3 gap-4">
            {(["necessidades", "desejos", "poupanca"] as const).map(block => {
              const b = blocks[block];
              const cats = categories.filter(c => c.block === block);
              const budgeted = cats.reduce((s, c) => s + c.budgeted, 0);
              const spent = arredondar(cats.reduce((s, c) => s + c.spent, 0) * factor);
              const ideal = porcentagemDe(income, b.pct);
              const pctUsed = budgeted > 0 ? Math.round((spent / budgeted) * 100) : 0;
              return (
                <Card key={block}>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xl">{b.emoji}</span>
                      <div>
                        <p className="font-semibold text-foreground">{b.label} ({b.pct}%)</p>
                        <p className="text-xs text-muted-foreground">Ideal: {fmt(ideal)}</p>
                      </div>
                    </div>
                    <Progress value={Math.min(pctUsed, 100)} className="h-2.5 mb-2" />
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{fmt(spent)} gasto</span>
                      <span className={cn("font-medium", pctUsed > 100 ? "text-destructive" : pctUsed > 80 ? "text-warning" : "text-primary")}>{pctUsed}%</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Orçado: {fmt(budgeted)}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pie Chart - Budget Distribution */}
          <Card>
            <CardHeader><CardTitle className="text-base">Distribuição do Orçamento</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={[
                      { name: "Necessidades (50%)", value: porcentagemDe(income, 50) },
                      { name: "Desejos (30%)", value: porcentagemDe(income, 30) },
                      { name: "Poupança (20%)", value: porcentagemDe(income, 20) },
                    ]}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    labelLine={true}
                    label={({ name, value }: { name: string; value: number }) => `${name}: ${fmt(value)}`}
                    outerRadius={110}
                  >
                    <Cell fill="hsl(var(--primary))" />
                    <Cell fill="hsl(var(--info))" />
                    <Cell fill="hsl(var(--accent))" />
                  </Pie>
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-success/10 via-info/5 to-success/10 border-success/30">
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground mb-1">Renda total</p>
            <p className="text-xl font-bold bg-gradient-to-r from-success to-info bg-clip-text text-transparent">{fmt(income)}</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-warning/10 via-warning/5 to-warning/10 border-warning/30">
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground mb-1">Total orçado</p>
            <p className="text-xl font-bold bg-gradient-to-r from-warning to-warning bg-clip-text text-transparent">{fmt(totalBudgeted)}</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-destructive/10 via-destructive/5 to-destructive/10 border-destructive/30">
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground mb-1">Total gasto</p>
            <p className="text-xl font-bold bg-gradient-to-r from-destructive to-destructive bg-clip-text text-transparent">{fmt(arredondar(totalSpent * factor))}</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-info/10 via-info/5 to-success/10 border-info/30">
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground mb-1">Saldo livre</p>
            <p className="text-xl font-bold bg-gradient-to-r from-info to-success bg-clip-text text-transparent">{fmt(freeBalance)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts & Insights */}
      <div className="grid md:grid-cols-2 gap-4">
        {overBudget.length > 0 && (
          <Card className="border-destructive/30">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <p className="font-medium text-destructive text-sm">Categorias acima do orçamento</p>
              </div>
              {overBudget.map(c => (
                <div key={c.id} className="flex justify-between text-sm py-1">
                  <span className="text-foreground">{c.icon} {c.name}</span>
                  <span className="text-destructive font-medium">+{fmt(c.spent - c.budgeted)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
        {underBudget.length > 0 && (
          <Card className="border-primary/30">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <p className="font-medium text-primary text-sm">Categorias com folga (&gt;30%)</p>
              </div>
              {underBudget.map(c => (
                <div key={c.id} className="flex justify-between text-sm py-1">
                  <span className="text-foreground">{c.icon} {c.name}</span>
                  <span className="text-primary font-medium">{fmt(c.budgeted - c.spent)} sobrando</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Insights & Recommendations */}
      <Card>
        <CardHeader><CardTitle className="text-base">Insights & Recomendações</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {situacaoTotal && (
            <div className={cn("flex gap-3 p-3 rounded-lg border", situacaoTotal.situacao === "acima" ? "bg-destructive/10 border-destructive/30" : "bg-info/10 border-info/30")}>
              <div className="text-2xl shrink-0">📊</div>
              <div className="min-w-0">
                <p className="font-medium text-sm text-foreground">
                  {situacaoTotal.situacao === "acima" ? "Acima do orçamento do mês" : "Dentro do orçamento do mês"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {situacaoTotal.situacao === "acima"
                    ? `Você gastou ${fmt(totalSpent)} de ${fmt(totalBudgeted)} orçados: ${situacaoTotal.pct}% a mais`
                    : `Você usou ${situacaoTotal.pct}% do orçado (${fmt(totalSpent)} de ${fmt(totalBudgeted)})`}
                </p>
              </div>
            </div>
          )}
          {overBudget.length > 0 && (() => {
            const maior = overBudget.reduce((a, c) => (c.spent - c.budgeted > a.spent - a.budgeted ? c : a));
            return (
              <div className="flex gap-3 p-3 rounded-lg bg-warning/10 border border-warning/30">
                <div className="text-2xl shrink-0">💡</div>
                <div className="min-w-0">
                  <p className="font-medium text-sm text-foreground">Oportunidade de economia</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Reduzindo "{maior.name}" em 15% você economizaria {fmt(porcentagemDe(maior.spent, 15))}/mês</p>
                </div>
              </div>
            );
          })()}
          {poupancaOrcada > 0 && (
            <div className="flex gap-3 p-3 rounded-lg bg-success/10 border border-success/30">
              <div className="text-2xl shrink-0">🎯</div>
              <div className="min-w-0">
                <p className="font-medium text-sm text-foreground">
                  {poupancaGuardada >= poupancaOrcada ? "Meta de poupança atingida" : "Poupança em andamento"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">Sua poupança está em {fmt(poupancaGuardada)} dos {fmt(poupancaOrcada)} planejados</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Budget Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base">Orçamento por Categoria</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {selectedYear === "Todos" ? "Todos os anos" : `Ano ${selectedYear}`} — exibindo mês atual
            </p>
          </div>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger aria-label="Filtrar por ano" className="w-36 h-8 text-sm">
              <SelectValue placeholder="Todos os anos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Todos">Todos os anos</SelectItem>
              {availableYears.map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <ul className="md:hidden space-y-2">
            {linhasCategoria.map(({ cat, spent, remaining, pct }) => (
              <li key={cat.id} className="rounded-lg border border-border/70 bg-card p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-foreground">{cat.icon} {cat.name}</p>
                  <p className={cn("font-medium font-mono-numbers", pct > 100 ? "text-destructive" : pct > 80 ? "text-warning" : "text-primary")}>{pct}%</p>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: getBarColor(spent, cat.budgeted) }} />
                </div>
                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <div><dt className="text-muted-foreground">Orçado</dt><dd className="font-mono-numbers">{fmt(cat.budgeted)}</dd></div>
                  <div><dt className="text-muted-foreground">Gasto</dt><dd className="font-mono-numbers">{fmt(spent)}</dd></div>
                  <div><dt className="text-muted-foreground">Restante</dt><dd className={cn("font-medium font-mono-numbers", remaining < 0 ? "text-destructive" : "text-foreground")}>{fmt(remaining)}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Orçado</TableHead>
                <TableHead className="text-right">Gasto</TableHead>
                <TableHead className="text-right">Restante</TableHead>
                <TableHead className="text-right">% usado</TableHead>
                <TableHead className="w-32">Progresso</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhasCategoria.map(({ cat, spent, remaining, pct }) => {
                return (
                  <TableRow key={cat.id} className="cursor-pointer hover:bg-muted/50">
                    <TableCell className="font-medium">{cat.icon} {cat.name}</TableCell>
                    <TableCell className="text-right">{fmt(cat.budgeted)}</TableCell>
                    <TableCell className="text-right">{fmt(spent)}</TableCell>
                    <TableCell className={cn("text-right font-medium", remaining < 0 ? "text-destructive" : "text-foreground")}>{fmt(remaining)}</TableCell>
                    <TableCell className={cn("text-right font-medium", pct > 100 ? "text-destructive" : pct > 80 ? "text-warning" : "text-primary")}>{pct}%</TableCell>
                    <TableCell>
                      <div className="h-2 rounded-full bg-secondary overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: getBarColor(spent, cat.budgeted) }} />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Member balance */}
      {showByMember && members.length > 1 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Divisão entre Membros</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {members.map(m => {
                const share = porcentagemDe(totalSpent, m.contributionPct);
                const diff = m.contribution - share;
                return (
                  <div key={m.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div>
                      <p className="font-medium text-foreground">{m.name}</p>
                      <p className="text-xs text-muted-foreground">Contribui: {fmt(m.contribution)} ({m.contributionPct}%)</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Parte das despesas: {fmt(share)}</p>
                      <p className={cn("text-sm font-medium", diff >= 0 ? "text-primary" : "text-destructive")}>
                        {diff >= 0 ? `Sobra ${fmt(diff)}` : `Faltam ${fmt(Math.abs(diff))}`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* History Chart */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base">Histórico Mensal</CardTitle>
            <CardDescription>
              {selectedYear === "Todos"
                ? `${filteredHistory.length} meses (${availableYears[0]}–${availableYears[availableYears.length - 1]})`
                : `${filteredHistory.length} meses de ${selectedYear}`}
            </CardDescription>
          </div>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger aria-label="Filtrar por ano" className="w-36 h-8 text-sm">
              <SelectValue placeholder="Todos os anos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Todos">Todos os anos</SelectItem>
              {availableYears.map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={380}>
            <BarChart data={filteredHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis tickFormatter={v => fmtCompacto(v)} width={72} fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Legend />
              <Bar dataKey="orcado" name="Orçado" fill="hsl(var(--muted-foreground) / 0.3)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gasto" name="Gasto" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Edit income dialog */}
      <Dialog open={editingIncome} onOpenChange={setEditingIncome}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar Renda Mensal</DialogTitle></DialogHeader>
          <div><Label>Renda familiar total (R$)</Label><Input type="text" inputMode="decimal" placeholder="0,00" value={tempIncome} onChange={e => setTempIncome(e.target.value)} className="mt-1" /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingIncome(false)}>Cancelar</Button>
            <Button onClick={() => {
              const nova = lerCentavos(tempIncome);
              const renda = nova && nova > 0 ? nova : income;
              setIncome(renda); setEditingIncome(false);
              void gravar(renda, method);
              toast({ title: "Renda atualizada" });
            }}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
