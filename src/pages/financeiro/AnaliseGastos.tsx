import { fmt, fmtCompacto } from "@/lib/format";
import { arredondar, porcentagemDe } from "@/lib/dinheiro";
import { useTransacoes } from "@/hooks/useTransacoes";
import { blocoDe, ehAssinatura, ICONE_BLOCO } from "@/lib/categorias";
import { anoMes, ultimosMeses } from "@/lib/painel";
import type { Transacao } from "@/types/financeiro";
import { useState, useMemo } from "react";
import { useProfile } from "@/contexts/ProfileContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus, Lightbulb, ArrowDown, ArrowUp, BarChart3 } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { Treemap, ResponsiveContainer, PieChart, Pie, Cell, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";


interface SpendingCategory {
  name: string;
  group: "necessidades" | "desejos" | "poupanca";
  icon: string;
  months: Record<string, number>; // centavos — "2026-03": 150000
}

/** Padrões de nome para os cartões temáticos (categorias são nomeadas pelo usuário). */
const CAT = {
  mercado: /mercado|feira|hortifr|padaria|açougue|acougue/i,
  restaurante: /restaur|lanchonete|bar\b/i,
  delivery: /delivery|ifood|rappi/i,
  combustivel: /combust|gasolina|etanol|posto/i,
  app: /uber|\b99\b|t[aá]xi|transporte/i,
  manutencao: /manuten|oficina|mec[aâ]nic/i,
  lazer: /lazer|entreten|cinema|show/i,
};

/** Despesas reais dos últimos 6 meses agrupadas por categoria. */
function montarGastos(txs: Transacao[], hoje: Date) {
  const allMonths = ultimosMeses(hoje, 6);
  const monthLabels: Record<string, string> = Object.fromEntries(allMonths.map((m) => {
    const [y, mm] = m.split("-").map(Number);
    const r = new Date(y, mm - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    return [m, `${r.charAt(0).toUpperCase()}${r.slice(1)}/${String(y).slice(2)}`];
  }));
  const mapa = new Map<string, SpendingCategory>();
  const subs = new Map<string, number>();
  const ultimo = allMonths[allMonths.length - 1];
  for (const t of txs) {
    if (t.tipo !== "despesa") continue;
    const mes = t.data.slice(0, 7);
    if (!allMonths.includes(mes)) continue;
    const group = blocoDe(t.categoria);
    const c = mapa.get(t.categoria) ?? { name: t.categoria, group, icon: ICONE_BLOCO[group], months: {} };
    c.months[mes] = (c.months[mes] ?? 0) + t.valor;
    mapa.set(t.categoria, c);
    if (mes === ultimo && ehAssinatura(t.categoria)) subs.set(t.descricao, (subs.get(t.descricao) ?? 0) + t.valor);
  }
  const subscriptions = [...subs.entries()].map(([name, value]) => ({ name, value }));
  return { spendingData: [...mapa.values()], allMonths, monthLabels, subscriptions };
}

/** Preço médio de uma refeição por delivery, em centavos (R$ 35). */
const PRECO_REFEICAO = 3500;

const catColors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--info)", "var(--warning)", "var(--success)", "var(--destructive)", "var(--muted-foreground)"];

interface TreemapContentProps {
  x?: number; y?: number; width?: number; height?: number;
  name?: string; depth?: number; value?: number; size?: number; fill?: string;
}

export function CustomTreemapContent(props: TreemapContentProps) {
  const { x = 0, y = 0, width, height, name, depth } = props;
  // O Recharts também chama o content para o nó raiz (depth 0), que não tem `size`
  // nem cor própria — desenhá-lo derrubava a página. `value` é o total calculado pelo gráfico.
  const size: number = props.value ?? props.size ?? 0;
  if (depth === 0 || !width || !height || width < 40 || height < 30) return null;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={props.fill} rx={4} stroke="hsl(var(--background))" strokeWidth={2} />
      {width > 60 && height > 40 && (
        <>
          <text x={x + width / 2} y={y + height / 2 - 6} textAnchor="middle" fill="hsl(var(--primary-foreground))" fontSize={width > 100 ? 12 : 10} fontWeight="600">{name}</text>
          <text x={x + width / 2} y={y + height / 2 + 10} textAnchor="middle" fill="hsl(var(--primary-foreground) / 0.8)" fontSize={10}>{fmt(size)}</text>
        </>
      )}
    </g>
  );
}

export default function AnaliseGastos() {
  const { isEmpresarial } = useProfile();
  const { data: txs = [] } = useTransacoes();
  const { spendingData, allMonths, monthLabels, subscriptions } = useMemo(() => montarGastos(txs, new Date()), [txs]);
  const [period, setPeriod] = useState(() => anoMes(new Date()));
  const [compareWith, setCompareWith] = useState(() => { const d = new Date(); return anoMes(new Date(d.getFullYear(), d.getMonth() - 1, 1)); });
  const [savingsEscolhida, setSavingsCategory] = useState<string | null>(null);
  const [savingsAmount, setSavingsAmount] = useState([20000]); // centavos (R$ 200)

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <BarChart3 className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold text-foreground">Análise de Gastos</h2>
        <p className="text-muted-foreground text-center max-w-md">Disponível apenas no perfil Pessoal.</p>
      </div>
    );
  }

  const getMonthTotal = (month: string) => spendingData.reduce((s, c) => s + (c.months[month] || 0), 0);
  const currentTotal = getMonthTotal(period);
  const avgTotal = arredondar(allMonths.reduce((s, m) => s + getMonthTotal(m), 0) / allMonths.length);
  const dailyAvg = arredondar(currentTotal / 30);

  // Treemap data
  const treemapData = spendingData
    .filter(c => (c.months[period] || 0) > 0 && c.group !== "poupanca")
    .map((c, i) => ({ name: `${c.icon} ${c.name}`, size: c.months[period] || 0, fill: `hsl(${catColors[i % catColors.length]})` }))
    .sort((a, b) => b.size - a.size);

  // Trend data
  const trendData = allMonths.map(m => {
    const total = spendingData.filter(c => c.group !== "poupanca").reduce((s, c) => s + (c.months[m] || 0), 0);
    const avg = allMonths.reduce((s, mm) => s + spendingData.filter(c => c.group !== "poupanca").reduce((ss, c) => ss + (c.months[mm] || 0), 0), 0) / allMonths.length;
    return { month: monthLabels[m], total, media: arredondar(avg), aboveAvg: total > avg };
  });

  // Soma das categorias cujo nome casa com o padrão: o usuário nomeia as próprias categorias,
  // então "Mercado", "Supermercado" e "Mercado/Feira" contam todas no mesmo bloco.
  const somaCat = (padrao: RegExp, mes: string) =>
    spendingData.filter(c => padrao.test(c.name)).reduce((s, c) => s + (c.months[mes] || 0), 0);
  const mediaCat = (padrao: RegExp, meses: string[]) =>
    meses.length ? arredondar(meses.reduce((s, m) => s + somaCat(padrao, m), 0) / meses.length) : 0;

  // Food breakdown
  const foodData = [
    { name: "Mercado", value: somaCat(CAT.mercado, period) },
    { name: "Restaurante", value: somaCat(CAT.restaurante, period) },
    { name: "Delivery", value: somaCat(CAT.delivery, period) },
  ];
  const deliveryMeals = Math.round((foodData[2].value || 0) / PRECO_REFEICAO);

  // Transport
  const transportData = [
    { name: "Combustível", value: somaCat(CAT.combustivel, period) },
    { name: "Uber/99", value: somaCat(CAT.app, period) },
    { name: "Manutenção", value: somaCat(CAT.manutencao, period) },
  ];

  // Comparison
  const comparisonData = spendingData.filter(c => c.group !== "poupanca").map(c => {
    const a = c.months[period] || 0;
    const b = c.months[compareWith] || 0;
    const diff = a - b;
    const diffPct = b > 0 ? ((a - b) / b) * 100 : a > 0 ? 100 : 0;
    return { ...c, current: a, previous: b, diff, diffPct };
  }).filter(c => c.current > 0 || c.previous > 0).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

  // Insights
  const insights: { text: string; type: "up" | "down" | "neutral" }[] = [];
  const biggestIncrease = comparisonData.filter(c => c.diff > 0).sort((a, b) => b.diffPct - a.diffPct)[0];
  const biggestSaving = comparisonData.filter(c => c.diff < 0).sort((a, b) => a.diff - b.diff)[0];
  if (biggestIncrease && biggestIncrease.diffPct > 10) insights.push({ text: `Você gastou ${biggestIncrease.diffPct.toFixed(0)}% a mais em ${biggestIncrease.name} do que no mês anterior (+${fmt(biggestIncrease.diff)})`, type: "up" });
  if (biggestSaving) insights.push({ text: `Sua maior economia foi em ${biggestSaving.name}: ${fmt(biggestSaving.diff)}`, type: "down" });
  const maxGrowthCat = comparisonData.filter(c => c.diff > 0).sort((a, b) => b.diff - a.diff)[0];
  if (maxGrowthCat) insights.push({ text: `Categoria que mais cresceu: ${maxGrowthCat.name} (+${fmt(maxGrowthCat.diff)})`, type: "up" });
  insights.push({ text: `Você está gastando ${fmt(dailyAvg)}/dia em média este mês`, type: "neutral" });

  // Subscriptions
  const totalSubs = subscriptions.reduce((s, sub) => s + sub.value, 0);

  // Savings simulator — sem escolha, parte da maior despesa (fora poupança) do mês
  const elegiveis = spendingData.filter(c => c.group !== "poupanca" && (c.months[period] || 0) > 0)
    .sort((a, b) => (b.months[period] || 0) - (a.months[period] || 0));
  const savingsCategory = savingsEscolhida && elegiveis.some(c => c.name === savingsEscolhida)
    ? savingsEscolhida : elegiveis[0]?.name ?? "";
  const savingsMonthly = savingsAmount[0];
  const savingsYearly = savingsMonthly * 12;
  const savings5yr = (() => { let b = 0; const r = Math.pow(1.10, 1/12) - 1; for (let i = 0; i < 60; i++) b = b * (1 + r) + savingsMonthly; return arredondar(b); })();

  // Delivery avg last 3
  const deliveryAvg3 = mediaCat(CAT.delivery, allMonths.slice(-3));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Análise de Gastos</h1>
          <p className="text-muted-foreground">Entenda para onde vai seu dinheiro</p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger aria-label="Mês de referência" className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>{allMonths.map(m => <SelectItem key={m} value={m}>{monthLabels[m]}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <HeroCard
        variant="violet-purple"
        label="Gasto total no mês"
        value={fmt(currentTotal)}
        badges={[
          `Média diária: ${fmt(dailyAvg)}`,
          `Média mensal (6m): ${fmt(avgTotal)}`,
          `vs média: ${currentTotal > avgTotal ? "+" : ""}${fmt(currentTotal - avgTotal)}`,
        ]}
      />

      {/* Treemap + Trend */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Mapa de Gastos</CardTitle><CardDescription>Blocos proporcionais ao valor gasto</CardDescription></CardHeader>
          <CardContent>
            {treemapData.length === 0 ? (
              <div className="h-[380px] flex items-center justify-center text-sm text-muted-foreground text-center px-6">
                Nenhuma despesa lançada em {monthLabels[period]}.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={380}>
                <Treemap data={treemapData} dataKey="size" aspectRatio={4/3} content={<CustomTreemapContent />} />
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Tendência de Gastos</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={380}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <YAxis tickFormatter={v => fmtCompacto(v)} width={72} fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <Tooltip formatter={(v: number) => fmt(v)} />
                <Line type="monotone" dataKey="total" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={({ cx, cy, payload, index }: { cx?: number; cy?: number; payload: { aboveAvg: boolean }; index: number }) => (
                  <circle key={index} cx={cx} cy={cy} r={5} fill={payload.aboveAvg ? "hsl(var(--destructive))" : "hsl(var(--primary))"} stroke="hsl(var(--background))" strokeWidth={2} />
                )} name="Total" />
                <Line type="monotone" dataKey="media" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" strokeWidth={1.5} dot={false} name="Média" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Habits */}
      <h2 className="text-lg font-semibold text-foreground">Seus Hábitos de Consumo</h2>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Food */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">🍽️ Alimentação</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={120}>
              <PieChart><Pie data={foodData} dataKey="value" cx="50%" cy="50%" outerRadius={45} innerRadius={25} label={false}>
                <Cell fill="hsl(var(--chart-4))" /><Cell fill="hsl(var(--chart-1))" /><Cell fill="hsl(var(--chart-3))" />
              </Pie><Tooltip formatter={(v: number) => fmt(v)} /></PieChart>
            </ResponsiveContainer>
            <div className="space-y-1 text-xs">
              {foodData.map((f) => (
                <div key={f.name} className="flex justify-between"><span className="text-muted-foreground">{f.name}</span><span className="font-medium text-foreground">{fmt(f.value)}</span></div>
              ))}
              <p className="text-muted-foreground pt-1">~{deliveryMeals} refeições por delivery</p>
            </div>
          </CardContent>
        </Card>

        {/* Transport */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">🚗 Transporte</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {transportData.map(t => (
                <div key={t.name} className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">{t.name}</span>
                  <span className="text-sm font-medium text-foreground">{fmt(t.value)}</span>
                </div>
              ))}
              <div className="pt-2 border-t">
                <div className="flex justify-between"><span className="text-xs font-medium text-foreground">Total</span><span className="text-sm font-bold text-foreground">{fmt(transportData.reduce((s, t) => s + t.value, 0))}</span></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Subscriptions */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">📺 Assinaturas</CardTitle></CardHeader>
          <CardContent>
            <p className="text-lg font-bold text-foreground mb-2">{fmt(totalSubs)}<span className="text-xs text-muted-foreground font-normal">/mês</span></p>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {subscriptions.map(sub => (
                <div key={sub.name} className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{sub.name}</span>
                  <span className="text-foreground">{fmt(sub.value)}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">{subscriptions.length} assinaturas ativas</p>
          </CardContent>
        </Card>

        {/* Leisure */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">🎬 Lazer</CardTitle></CardHeader>
          <CardContent>
            <p className="text-lg font-bold text-foreground">{fmt(somaCat(CAT.lazer, period))}</p>
            <p className="text-xs text-muted-foreground mb-2">Entretenimento e cultura</p>
            {(() => {
              const current = somaCat(CAT.lazer, period);
              const avg = mediaCat(CAT.lazer, allMonths);
              const pct = avg > 0 ? ((current - avg) / avg) * 100 : 0;
              return <Badge variant={pct > 0 ? "destructive" : "default"} className="text-xs">{pct > 0 ? "+" : ""}{pct.toFixed(0)}% vs média</Badge>;
            })()}
          </CardContent>
        </Card>
      </div>

      {/* Comparison */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div><CardTitle className="text-base">Comparativo Mensal</CardTitle><CardDescription>{monthLabels[period]} vs {monthLabels[compareWith]}</CardDescription></div>
          <Select value={compareWith} onValueChange={setCompareWith}>
            <SelectTrigger aria-label="Mês de comparação" className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>{allMonths.filter(m => m !== period).map(m => <SelectItem key={m} value={m}>{monthLabels[m]}</SelectItem>)}</SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <ul className="md:hidden space-y-2">
            {comparisonData.map(c => (
              <li key={c.name} className="rounded-lg border border-border/70 bg-card p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-foreground">{c.icon} {c.name}</p>
                  <span className="flex items-center gap-1">
                    {c.diff > 0 ? <ArrowUp className="h-4 w-4 text-destructive" /> : c.diff < 0 ? <ArrowDown className="h-4 w-4 text-primary" /> : <Minus className="h-4 w-4 text-muted-foreground" />}
                    <span className={cn("text-sm font-medium font-mono-numbers", c.diff > 0 ? "text-destructive" : c.diff < 0 ? "text-primary" : "text-muted-foreground")}>{c.diffPct > 0 ? "+" : ""}{c.diffPct.toFixed(0)}%</span>
                  </span>
                </div>
                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <div><dt className="text-muted-foreground">{monthLabels[period]}</dt><dd className="font-mono-numbers">{fmt(c.current)}</dd></div>
                  <div><dt className="text-muted-foreground">{monthLabels[compareWith]}</dt><dd className="font-mono-numbers text-muted-foreground">{fmt(c.previous)}</dd></div>
                  <div><dt className="text-muted-foreground">Diferença</dt><dd className={cn("font-medium font-mono-numbers", c.diff > 0 ? "text-destructive" : c.diff < 0 ? "text-primary" : "text-muted-foreground")}>{c.diff > 0 ? "+" : ""}{fmt(c.diff)}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
          <Table className="hidden md:table">
            <TableHeader><TableRow>
              <TableHead>Categoria</TableHead><TableHead className="text-right">{monthLabels[period]}</TableHead>
              <TableHead className="text-right">{monthLabels[compareWith]}</TableHead><TableHead className="text-right">Diferença</TableHead><TableHead className="text-right">%</TableHead><TableHead className="w-8"></TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {comparisonData.map(c => (
                <TableRow key={c.name}>
                  <TableCell className="font-medium">{c.icon} {c.name}</TableCell>
                  <TableCell className="text-right">{fmt(c.current)}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{fmt(c.previous)}</TableCell>
                  <TableCell className={cn("text-right font-medium", c.diff > 0 ? "text-destructive" : c.diff < 0 ? "text-primary" : "text-muted-foreground")}>{c.diff > 0 ? "+" : ""}{fmt(c.diff)}</TableCell>
                  <TableCell className={cn("text-right text-sm", c.diff > 0 ? "text-destructive" : c.diff < 0 ? "text-primary" : "text-muted-foreground")}>{c.diffPct > 0 ? "+" : ""}{c.diffPct.toFixed(0)}%</TableCell>
                  <TableCell>{c.diff > 0 ? <ArrowUp className="h-4 w-4 text-destructive" /> : c.diff < 0 ? <ArrowDown className="h-4 w-4 text-primary" /> : <Minus className="h-4 w-4 text-muted-foreground" />}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Insights */}
      <div className="grid md:grid-cols-2 gap-3">
        {insights.map((ins, idx) => (
          <Card key={idx} className={cn(ins.type === "up" ? "border-destructive/20" : ins.type === "down" ? "border-primary/20" : "border-muted")}>
            <CardContent className="pt-4 pb-4 flex items-start gap-3">
              {ins.type === "up" ? <TrendingUp className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" /> :
               ins.type === "down" ? <TrendingDown className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" /> :
               <Lightbulb className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />}
              <p className="text-sm text-foreground">{ins.text}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Economy Opportunities */}
      <Card>
        <CardHeader><CardTitle className="text-base">💡 Oportunidades de Economia</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-sm text-foreground">Suas assinaturas somam <span className="font-semibold">{fmt(totalSubs)}/mês</span>. Cancelando 2 que você usa menos, economizaria ~<span className="font-semibold text-primary">{fmt(porcentagemDe(totalSubs, 25))}/mês = {fmt(porcentagemDe(totalSubs, 25) * 12)}/ano</span></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-sm text-foreground">Você gasta em média <span className="font-semibold">{fmt(deliveryAvg3)}/mês</span> em delivery (~{Math.round(deliveryAvg3 / PRECO_REFEICAO)} refeições). Reduzindo para 2x por semana, economizaria ~<span className="font-semibold text-primary">{fmt(porcentagemDe(deliveryAvg3, 40))}/mês</span></p>
          </div>
          {(() => {
            const lazerCurrent = somaCat(CAT.lazer, period);
            const lazerAvg = mediaCat(CAT.lazer, allMonths);
            if (lazerCurrent > lazerAvg * 1.3) return (
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm text-foreground">Seus gastos com lazer estão <span className="font-semibold text-destructive">{(((lazerCurrent - lazerAvg) / lazerAvg) * 100).toFixed(0)}% acima</span> da média dos últimos 6 meses</p>
              </div>
            );
            return null;
          })()}
        </CardContent>
      </Card>

      {/* Savings Simulator */}
      <Card>
        <CardHeader><CardTitle className="text-base">🧮 Simulador de Economia</CardTitle><CardDescription>"Se eu economizar R$ X por mês em {savingsCategory}..."</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Categoria</Label>
              <Select value={savingsCategory} onValueChange={setSavingsCategory}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{elegiveis.map(c => <SelectItem key={c.name} value={c.name}>{c.icon} {c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <div className="flex justify-between"><Label>Economia mensal</Label><span className="text-sm font-medium text-foreground">{fmt(savingsMonthly)}</span></div>
              <Slider min={5000} max={Math.max(spendingData.find(c => c.name === savingsCategory)?.months[period] || 50000, 50000)} step={5000} value={savingsAmount} onValueChange={setSavingsAmount} className="mt-2" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="bg-muted/50"><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Em 12 meses</p>
              <p className="text-lg font-bold text-primary">{fmt(savingsYearly)}</p>
            </CardContent></Card>
            <Card className="bg-muted/50"><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Investido a 10% a.a. em 5 anos</p>
              <p className="text-lg font-bold text-primary">{fmt(savings5yr)}</p>
            </CardContent></Card>
            <Card className="bg-muted/50"><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Rendimento sobre a economia</p>
              <p className="text-lg font-bold text-primary">{fmt(savings5yr - savingsMonthly * 60)}</p>
            </CardContent></Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
