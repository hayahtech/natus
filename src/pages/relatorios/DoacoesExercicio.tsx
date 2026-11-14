import { fmt } from "@/lib/format";
import { useTransacoes } from "@/hooks/useTransacoes";
import type { Transacao } from "@/types/financeiro";
import { useState, useMemo } from "react";
import { useProfile } from "@/contexts/ProfileContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Heart, Download, FileText, CheckCircle2 } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { format, parseISO } from "date-fns";

interface Donation {
  id: string;
  date: string;
  beneficiary: string;
  cnpj?: string;
  type: "dinheiro" | "dizimo" | "oferta" | "bens" | "patrocinio" | "outro";
  amount: number;
  deductible: boolean;
  hasReceipt: boolean;
  category: string;
}

const DOACAO = /doa[cç]|d[ií]zimo|oferta|caridade|patroc/i;

/** Doações = despesas reais cuja categoria é de doação/dízimo/oferta. */
function doacoesDe(txs: Transacao[]): Donation[] {
  return txs.filter(t => t.tipo === "despesa" && DOACAO.test(t.categoria)).map(t => {
    const type: Donation["type"] = /d[ií]zimo/i.test(t.categoria) ? "dizimo" : /oferta/i.test(t.categoria) ? "oferta" : /patroc/i.test(t.categoria) ? "patrocinio" : "dinheiro";
    return { id: t.id, date: t.data, beneficiary: t.descricao, type, amount: t.valor, deductible: false, hasReceipt: false, category: t.categoria };
  });
}

const TYPE_LABELS: Record<string, string> = { dinheiro: "Dinheiro", dizimo: "Dízimo", oferta: "Oferta", bens: "Bens", patrocinio: "Patrocínio", outro: "Outro" };
const PIE_COLORS = ["hsl(var(--chart-4))", "hsl(var(--chart-1))", "hsl(var(--chart-3))", "hsl(var(--destructive))", "hsl(var(--chart-2))", "hsl(var(--info))"];

export default function DoacoesExercicio() {
  const { isEmpresarial } = useProfile();
  const { data: txs = [] } = useTransacoes();
  const donations = useMemo(() => doacoesDe(txs), [txs]);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [filterType, setFilterType] = useState("all");

  const filtered = useMemo(() => {
    let list = donations.filter(d => d.date.startsWith(year));
    if (filterType !== "all") list = list.filter(d => d.type === filterType);
    return list;
  }, [donations, year, filterType]);

  const totalDonated = filtered.reduce((s, d) => s + d.amount, 0);
  const totalDeductible = filtered.filter(d => d.deductible).reduce((s, d) => s + d.amount, 0);
  const byType = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach(d => map.set(d.type, (map.get(d.type) || 0) + d.amount));
    return Array.from(map.entries()).map(([name, value]) => ({ name: TYPE_LABELS[name] || name, value }));
  }, [filtered]);

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Heart className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold text-foreground">Doações do Exercício</h2>
        <p className="text-muted-foreground text-center max-w-md">Disponível apenas no perfil Pessoal.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-relatorio">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Doações do Exercício</h1>
          <p className="text-muted-foreground">Relatório anual de doações para declaração de IR</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger aria-label="Ano do exercício" className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="2026">2026</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" className="gap-2" onClick={() => toast({ title: "PDF gerado", description: "Relatório de doações exportado." })}>
            <Download className="h-4 w-4" /> Exportar PDF
          </Button>
        </div>
      </div>

      <HeroCard
        variant="orange-amber"
        label="Total doado no exercício"
        value={fmt(totalDonated)}
        badges={[
          `Dedutível no IR: ${fmt(totalDeductible)}`,
          `${filtered.length} doação${filtered.length !== 1 ? "ões" : ""} no ano`,
          `${filtered.filter(d => d.hasReceipt).length} com comprovante`,
        ]}
      />

      {/* Chart + info */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Composição por Tipo</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={byType} cx="50%" cy="50%" innerRadius={40} outerRadius={75} dataKey="value" stroke="none">
                  {byType.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => fmt(v)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 justify-center mt-2">
              {byType.map((d, i) => (
                <div key={d.name} className="flex items-center gap-1.5 text-xs">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="text-foreground">{d.name}: {fmt(d.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20">
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <p className="font-semibold text-foreground">Dedutibilidade no IR</p>
            </div>
            <p className="text-sm text-muted-foreground">
              Apenas doações a Fundos da Criança/Adolescente, do Idoso, incentivos culturais (Lei Rouanet) e desportivos podem ser deduzidas do Imposto de Renda, respeitando o limite de 6% do IR devido.
            </p>
            <p className="text-xs text-warning-foreground bg-warning/10 p-2 rounded">
              ⚠️ Consulte seu contador sobre dedutibilidade. Este relatório é informativo.
            </p>
            {totalDeductible > 0 && (
              <div className="p-3 bg-primary/5 rounded-lg">
                <p className="text-sm text-foreground">Valor potencialmente dedutível: <span className="font-bold text-primary">{fmt(totalDeductible)}</span></p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3">
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger aria-label="Filtrar por tipo" className="w-48"><SelectValue placeholder="Tipo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            {Object.entries(TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="pt-4">
          <ul className="md:hidden space-y-2">
            {filtered.map(d => (
              <li key={d.id} className="rounded-lg border border-border/70 bg-card p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground break-words">{d.beneficiary}</p>
                    {d.cnpj && <p className="text-xs text-muted-foreground font-mono">{d.cnpj}</p>}
                    <p className="text-xs text-muted-foreground">{format(parseISO(d.date), "dd/MM/yyyy")}</p>
                  </div>
                  <p className="font-medium whitespace-nowrap font-mono-numbers">{fmt(d.amount)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="outline" className="text-xs">{TYPE_LABELS[d.type]}</Badge>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    Dedutível: {d.deductible ? <CheckCircle2 className="h-4 w-4 text-primary" aria-label="Sim" /> : <span>—</span>}
                  </span>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    Comprovante: {d.hasReceipt ? <FileText className="h-4 w-4 text-primary" aria-label="Sim" /> : <span className="text-destructive">Sem</span>}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Beneficiário</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="text-center">Dedutível</TableHead>
                <TableHead className="text-center">Comprovante</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(d => (
                <TableRow key={d.id}>
                  <TableCell className="text-sm">{format(parseISO(d.date), "dd/MM/yyyy")}</TableCell>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium text-foreground">{d.beneficiary}</p>
                      {d.cnpj && <p className="text-xs text-muted-foreground font-mono">{d.cnpj}</p>}
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{TYPE_LABELS[d.type]}</Badge></TableCell>
                  <TableCell className="text-right font-medium">{fmt(d.amount)}</TableCell>
                  <TableCell className="text-center">
                    {d.deductible ? <CheckCircle2 className="h-4 w-4 text-primary mx-auto" /> : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-center">
                    {d.hasReceipt ? <FileText className="h-4 w-4 text-primary mx-auto" /> : <span className="text-xs text-destructive">Sem</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
