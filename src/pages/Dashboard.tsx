import { fmt, fmtCompacto, capitalizarPrimeira } from "@/lib/format";
import { Link } from "react-router-dom";
import { useContas } from "@/hooks/useContas";
import { useTransacoes } from "@/hooks/useTransacoes";
import { useMetas } from "@/hooks/useMetas";
import { useRecorrentes } from "@/hooks/useRecorrentes";
import { useRegrasCategoria } from "@/hooks/useRegrasCategoria";
import { useFiltroPessoa } from "@/hooks/usePessoas";
import { filtrarPorPessoa } from "@/lib/pessoa";
import { anoMes, evolucaoMensal as calcEvolucao, porCategoria, receitasPorCategoria, resumoDoMes, serieMensal, variacaoPct } from "@/lib/painel";
import { OnboardingChecklist, ONBOARDING_STEPS, type OnboardingStep } from "@/components/OnboardingChecklist";
import {
  Wallet, Target, ShoppingCart, TrendingUp, TrendingDown, PiggyBank,
  HeartPulse, Users, ShieldCheck, BarChart3, ArrowRight,
  Gift, Minus, FileUp, Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";

const PIE_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--muted-foreground))",
];

const atalhos = [
  { to: "/orcamento-familiar",       label: "Orçamento Familiar",  icon: Wallet,     cor: "icon-container-primary" },
  { to: "/metas",                    label: "Metas",               icon: Target,     cor: "icon-container-violet"  },
  { to: "/compras-planejadas",       label: "Compras Planejadas",  icon: ShoppingCart,cor: "icon-container-amber"  },
  { to: "/analise-gastos",           label: "Análise de Gastos",   icon: BarChart3,  cor: "icon-container-primary" },
  { to: "/investimentos",            label: "Investimentos",       icon: TrendingUp, cor: "icon-container-emerald" },
  { to: "/aposentadoria",            label: "Aposentadoria",       icon: PiggyBank,  cor: "icon-container-rose"    },
  { to: "/saude-financeira",         label: "Saúde Financeira",    icon: HeartPulse, cor: "icon-container-rose"    },
  { to: "/familia",                  label: "Família",             icon: Users,      cor: "icon-container-violet"  },
  { to: "/consorcios",               label: "Consórcios",          icon: Users,      cor: "icon-container-emerald" },
  { to: "/protecao-garantias",       label: "Proteção",            icon: ShieldCheck,cor: "icon-container-primary" },
  { to: "/relatorios/doacoes",       label: "Doações",             icon: Gift,       cor: "icon-container-amber"   },
  { to: "/importar-extrato",         label: "Importar Extrato",    icon: FileUp,     cor: "icon-container-primary" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const w = 60, h = 22;
  const pts = data.map((v, i) =>
    `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`
  ).join(" ");
  return (
    <svg width={w} height={h} className="opacity-80">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const tooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1.5px solid hsl(var(--border))",
  borderRadius: "10px",
  fontSize: "12px",
  color: "hsl(var(--foreground))",
  boxShadow: "0 8px 24px rgb(0 0 0 / 0.12)",
  fontFamily: "'Switzer', sans-serif",
};

interface KpiProps {
  label: string; value: string; sub: string;
  variation?: number | null; sparkData: number[]; sparkColor: string;
  accentClass: string; neonClass: string; solid?: boolean;
}

function KpiCard({ label, value, sub, variation, sparkData, sparkColor, accentClass, neonClass, solid = false }: KpiProps) {
  const isUp = variation != null && variation > 0;
  const TrendIcon = variation == null ? Minus : isUp ? TrendingUp : TrendingDown;

  const labelCls  = solid ? "text-primary-foreground/70 dark:text-muted-foreground" : "text-muted-foreground";
  const valueCls  = solid ? "text-primary-foreground dark:text-foreground" : accentClass;
  const subCls    = solid ? "text-primary-foreground/65 dark:text-muted-foreground" : "text-muted-foreground";
  const trendCls  = solid
    ? "text-primary-foreground"
    : (variation == null ? "text-muted-foreground" : isUp ? "text-success" : "text-destructive");
  const spark     = solid ? "hsl(var(--primary-foreground) / 0.55)" : sparkColor;

  return (
    <div className={`rounded-xl p-5 ${neonClass} flex flex-col gap-3`}>
      <p className={`text-xs uppercase tracking-widest font-semibold ${labelCls}`}>{label}</p>
      <p className={`font-mono-numbers text-number-xl font-bold ${valueCls}`}>{value}</p>
      <div className="flex items-end justify-between">
        <div className="flex flex-col gap-0.5">
          {variation != null && (
            <div className={`flex items-center gap-1 text-xs font-semibold ${trendCls}`}>
              <TrendIcon className="h-3 w-3" />
              <span>{isUp ? "+" : ""}{variation}%</span>
            </div>
          )}
          <span className={`text-xs ${subCls}`}>{sub}</span>
        </div>
        <Sparkline data={sparkData} color={spark} />
      </div>
    </div>
  );
}

// ── Primeiro Acesso ───────────────────────────────────────────────────────────
function PrimeiroAcesso() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center gap-6 animate-fade-in">
      <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
        <Wallet className="h-10 w-10 text-primary" />
      </div>
      <div className="space-y-2 max-w-sm">
        <h1 className="font-display text-2xl font-bold text-foreground">Bem-vindo ao Natus</h1>
        <p className="text-sm text-muted-foreground">
          Para começar, cadastre suas contas bancárias. Elas são a base de tudo — saldos, transações e relatórios partem daqui.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          to="/contas"
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors"
        >
          <PiggyBank className="h-4 w-4" />
          Cadastrar primeira conta
        </Link>
        <Link
          to="/importar-extrato"
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
        >
          <FileUp className="h-4 w-4" />
          Importar extrato
        </Link>
      </div>
      <p className="text-xs text-muted-foreground/60 max-w-xs">
        Você pode adicionar quantas contas quiser: corrente, poupança, investimentos e cartão de crédito.
      </p>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { data: contas = [], isLoading: loadingContas } = useContas();
  const { data: transacoes = [] } = useTransacoes();
  const { data: metasData = [] } = useMetas();
  const { regras: recorrentes } = useRecorrentes();
  const { regras: regrasCategoria } = useRegrasCategoria();

  const { filtro } = useFiltroPessoa();
  const hoje = new Date();
  const mes = anoMes(hoje);
  const mesAnterior = anoMes(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1));
  const txs = filtrarPorPessoa(transacoes, filtro);
  const contasVisiveis = filtrarPorPessoa(contas, filtro).filter((c) => c.ativa);
  const saldoContas = contasVisiveis.reduce((s, c) => s + c.saldo, 0);

  const resumoMes = resumoDoMes(txs, mes);
  const resumoAnterior = resumoDoMes(txs, mesAnterior);
  const evolucaoMensal = calcEvolucao(txs, hoje, 6);
  const despesasPorCategoria = porCategoria(txs, mes, "despesa");
  const totalDespesasCat = despesasPorCategoria.reduce((s, c) => s + c.value, 0);
  const rendimentos = receitasPorCategoria(txs, hoje);
  const totalRendimentos = rendimentos.reduce((s, r) => s + r.acumuladoAno, 0);
  const metas = filtrarPorPessoa(metasData, filtro)
    .filter((m) => m.status !== "concluida")
    .slice(0, 3)
    .map((m) => ({
      label: `${m.emoji} ${m.nome}`,
      progresso: m.valorAlvo > 0 ? Math.min(100, Math.round((m.valorAtual / m.valorAlvo) * 100)) : 0,
      meta: m.valorAlvo,
      atual: m.valorAtual,
      cor: "text-primary",
    }));
  const nomeMes = hoje.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const arred = (v: number | null) => (v == null ? null : Math.round(v * 10) / 10);

  const onboardingSteps: OnboardingStep[] = [
    { ...ONBOARDING_STEPS.contas, completed: contas.length > 0 },
    { ...ONBOARDING_STEPS.transacoes, completed: transacoes.length > 0 },
    { ...ONBOARDING_STEPS.metas, completed: metasData.length > 0 },
    { ...ONBOARDING_STEPS.recorrentes, completed: recorrentes.length > 0 },
    { ...ONBOARDING_STEPS.regras, completed: regrasCategoria.length > 0 },
  ];

  if (!loadingContas && contas.length === 0) {
    return <PrimeiroAcesso />;
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">

      {/* ── Onboarding ─────────────────────────────────────────────────────── */}
      <OnboardingChecklist steps={onboardingSteps} />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 animate-fade-in-down">
        <div>
          <p className="text-sm text-muted-foreground font-medium">
            Sua vida financeira pessoal, organizada.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Badge variant="outline" className="text-xs font-medium">{capitalizarPrimeira(nomeMes)}</Badge>
        </div>
      </div>

      {/* ── KPI Row ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Saldo somado das contas ativas */}
        <div className="kpi-blue rounded-xl p-5 col-span-2 lg:col-span-1 flex flex-col justify-center gap-1 animate-fade-in-up animation-delay-50">
          <p className="text-xs uppercase tracking-widest text-primary-foreground/70 dark:text-muted-foreground font-semibold">Saldo em contas</p>
          <p className="font-mono-numbers text-2xl font-black text-primary-foreground dark:text-foreground">{fmt(saldoContas)}</p>
          <p className="text-xs text-primary-foreground/70 dark:text-muted-foreground">{contasVisiveis.length} conta{contasVisiveis.length !== 1 ? "s" : ""} ativa{contasVisiveis.length !== 1 ? "s" : ""}</p>
        </div>

        <div className="animate-fade-in-up animation-delay-100">
          <KpiCard label="Receitas" value={fmt(resumoMes.receitas)} sub="este mês"
            variation={arred(variacaoPct(resumoMes.receitas, resumoAnterior.receitas))} sparkData={serieMensal(txs, hoje, "receita")}
            sparkColor="hsl(var(--success))" accentClass="text-success" neonClass="kpi-emerald" solid />
        </div>

        <div className="animate-fade-in-up animation-delay-200">
          <KpiCard label="Despesas" value={fmt(resumoMes.despesas)} sub="este mês"
            variation={arred(variacaoPct(resumoMes.despesas, resumoAnterior.despesas))} sparkData={serieMensal(txs, hoje, "despesa")}
            sparkColor="hsl(var(--destructive))" accentClass="text-destructive" neonClass="kpi-rose" solid />
        </div>

        <div className="animate-fade-in-up animation-delay-300">
          <KpiCard label="Poupança" value={resumoMes.poupancaPct == null ? "—" : `${Math.round(resumoMes.poupancaPct)}%`} sub={`${fmt(resumoMes.saldo)} de sobra no mês`}
            variation={null} sparkData={evolucaoMensal.map((e) => e.receitas - e.despesas)}
            sparkColor="hsl(var(--info))" accentClass="text-primary-foreground" neonClass="kpi-blue" solid />
        </div>
      </div>

      {/* ── Gráficos ───────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-fade-in-up animation-delay-200">
        <Card className="neon-card border-0 lg:col-span-2 shadow-none">
          <CardHeader className="pb-3 pt-5 px-6">
            <CardTitle className="text-sm font-semibold text-foreground">
              Receitas vs Despesas — Últimos 6 Meses
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-5">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={evolucaoMensal} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gRec" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gDesp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.30} />
                    <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.6} />
                <XAxis dataKey="mes" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11, fontFamily: "'Switzer', sans-serif" }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => fmtCompacto(v)} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10, fontFamily: "'IBM Plex Mono Variable', 'IBM Plex Mono', monospace" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), ""]} />
                <Area type="monotone" dataKey="receitas" name="Receitas" stroke="hsl(var(--primary))" strokeWidth={2.5} fill="url(#gRec)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                <Area type="monotone" dataKey="despesas" name="Despesas" stroke="hsl(var(--destructive))" strokeWidth={2.5} fill="url(#gDesp)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="neon-card-violet border-0 shadow-none">
          <CardHeader className="pb-3 pt-5 px-6">
            <CardTitle className="text-sm font-semibold text-foreground">Despesas por Categoria</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center px-4 pb-5">
            {despesasPorCategoria.length === 0 ? (
              <p className="text-xs text-muted-foreground py-16 text-center">Nenhuma despesa lançada neste mês.</p>
            ) : (<>
            <ResponsiveContainer width="100%" height={175}>
              <PieChart>
                <Pie data={despesasPorCategoria} cx="50%" cy="50%"
                  innerRadius={50} outerRadius={78} dataKey="value" paddingAngle={2.5}>
                  {despesasPorCategoria.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} strokeWidth={0} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number, name) => [fmt(v), name]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 w-full mt-1">
              {despesasPorCategoria.map((cat, i) => (
                <div key={cat.name} className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: PIE_COLORS[i] }} />
                  <span className="text-xs text-muted-foreground truncate">{cat.name}</span>
                  <span className="text-xs font-semibold text-foreground ml-auto">
                    {Math.round((cat.value / totalDespesasCat) * 100)}%
                  </span>
                </div>
              ))}
            </div>
            </>)}
          </CardContent>
        </Card>
      </div>

      {/* ── Receitas por categoria ─────────────────────────────────────────── */}
      {rendimentos.length > 0 && (
      <div className="animate-fade-in-up animation-delay-300">
        <div className="flex items-center gap-2.5 mb-4">
          <h2 className="font-display text-base font-semibold text-foreground">Receitas por categoria</h2>
          <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold badge-success">
            {fmt(totalRendimentos)} no ano
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {rendimentos.map((r, idx) => (
            <div key={r.categoria} className="kpi-teal rounded-xl p-4 space-y-3 animate-fade-in-up" style={{ animationDelay: `${0.05 * idx}s` }}>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 icon-container-emerald">
                <TrendingUp className="h-4 w-4" />
              </div>
              <p className="text-[12px] font-bold text-foreground leading-tight">{r.categoria}</p>
              <div className="space-y-1.5 border-t border-border/40 pt-2.5">
                <div className="flex justify-between items-baseline gap-1">
                  <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Este mês</span>
                  <span className="font-mono-numbers text-xs font-bold">{r.mesAtual > 0 ? fmt(r.mesAtual) : "—"}</span>
                </div>
                <div className="flex justify-between items-baseline gap-1">
                  <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">No ano</span>
                  <span className="font-mono-numbers text-xs font-semibold text-foreground">{fmt(r.acumuladoAno)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* ── CTA Importar ───────────────────────────────────────────────────── */}
      <div className="neon-card rounded-xl p-5 flex items-center gap-5 animate-fade-in-up animation-delay-400">
        <div className="w-12 h-12 rounded-xl icon-container-primary flex items-center justify-center shrink-0">
          <FileUp className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground">Importe seus extratos</p>
          <p className="text-xs text-muted-foreground mt-0.5">OFX ou CSV — banco e cartão de crédito</p>
        </div>
        <Button size="sm" className="shrink-0 gradient-primary border-0 hover:opacity-90 transition-opacity" asChild>
          <Link to="/importar-extrato">Importar</Link>
        </Button>
      </div>

      {/* ── Metas ──────────────────────────────────────────────────────────── */}
      <div className="animate-fade-in-up animation-delay-500">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-foreground">Progresso das Metas</h2>
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
            <Link to="/metas">Ver todas <ArrowRight className="h-3.5 w-3.5" /></Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {metas.length === 0 && (
            <p className="text-sm text-muted-foreground sm:col-span-3">Nenhuma meta em andamento.</p>
          )}
          {metas.map((meta, idx) => (
            <div
              key={meta.label}
              className="neon-card rounded-xl p-5 animate-fade-in-up"
              style={{ animationDelay: `${0.08 * idx}s` }}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <p className="text-sm font-semibold leading-tight text-foreground">{meta.label}</p>
                <span className={`font-mono-numbers text-sm font-black shrink-0 ${meta.cor}`}>
                  {meta.progresso}%
                </span>
              </div>
              <Progress value={meta.progresso} className="h-1.5 mb-3" />
              <div className="flex justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Atual</p>
                  <p className="font-mono-numbers text-xs font-bold text-foreground mt-0.5">{fmt(meta.atual)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Meta</p>
                  <p className="font-mono-numbers text-xs font-semibold text-muted-foreground mt-0.5">{fmt(meta.meta)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Atalhos ────────────────────────────────────────────────────────── */}
      <div className="animate-fade-in-up animation-delay-600">
        <h2 className="font-display text-base font-semibold text-foreground mb-4">Acessar</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {atalhos.map((item, idx) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center gap-3 p-3.5 rounded-xl border border-border/60 hover:border-primary/35 hover:bg-muted/40 transition-all duration-200 group"
              style={{ animationDelay: `${0.03 * idx}s` }}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.cor}`}>
                <item.icon className="h-4 w-4" />
              </div>
              <span className="text-xs font-semibold leading-tight text-foreground">{item.label}</span>
              <ArrowRight className="h-3.5 w-3.5 ml-auto opacity-0 group-hover:opacity-50 transition-opacity shrink-0" />
            </Link>
          ))}
        </div>
      </div>

    </div>
  );
}
