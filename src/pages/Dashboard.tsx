import { fmt } from "@/lib/format";
import { Link } from "react-router-dom";
import { useContas } from "@/hooks/useContas";
import { useTransacoes } from "@/hooks/useTransacoes";
import { useMetas } from "@/hooks/useMetas";
import { useRecorrentes } from "@/hooks/useRecorrentes";
import { useRegrasCategoria } from "@/hooks/useRegrasCategoria";
import { OnboardingChecklist, ONBOARDING_STEPS, type OnboardingStep } from "@/components/OnboardingChecklist";
import {
  Wallet, Target, ShoppingCart, TrendingUp, TrendingDown, PiggyBank,
  HeartPulse, Users, ShieldCheck, BarChart3, ArrowRight,
  Gift, Minus, CreditCard, FileUp,
  Percent, Briefcase, Heart, Star, Trophy, Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";

// ── Mock data ─────────────────────────────────────────────────────────────────

const evolucaoMensal = [
  { mes: "Nov", receitas: 10200, despesas: 7800 },
  { mes: "Dez", receitas: 13500, despesas: 9100 },
  { mes: "Jan", receitas: 11800, despesas: 8200 },
  { mes: "Fev", receitas: 12100, despesas: 7600 },
  { mes: "Mar", receitas: 11400, despesas: 8900 },
  { mes: "Abr", receitas: 12500, despesas: 8340 },
];

const despesasPorCategoria = [
  { name: "Moradia",    value: 2800 },
  { name: "Alimentação",value: 1850 },
  { name: "Transporte", value: 980  },
  { name: "Saúde",      value: 620  },
  { name: "Lazer",      value: 540  },
  { name: "Outros",     value: 1550 },
];

const PIE_COLORS = [
  "hsl(239,84%,62%)",
  "hsl(262,80%,64%)",
  "hsl(38,100%,58%)",
  "hsl(168,76%,42%)",
  "hsl(330,75%,60%)",
  "hsl(215,20%,55%)",
];

const rendimentos = [
  {
    tipo: "Dividendos",
    descricao: "ITSA4 · BBAS3 · PETR4",
    mesAtual: 312.40,
    acumuladoAno: 1_847.60,
    icon: TrendingUp,
    neon: "kpi-teal",
    iconClass: "icon-container-emerald",
    accentClass: "text-white dark:text-teal-400",
    variacao: 8.3,
  },
  {
    tipo: "JSCP",
    descricao: "Juros sobre Capital Próprio",
    mesAtual: 118.90,
    acumuladoAno: 534.20,
    icon: Percent,
    neon: "kpi-teal",
    iconClass: "icon-container-emerald",
    accentClass: "text-white dark:text-teal-400",
    variacao: 2.1,
  },
  {
    tipo: "Remunerações",
    descricao: "Salário · PLR · Horas extras",
    mesAtual: 9_200.00,
    acumuladoAno: 36_800.00,
    icon: Briefcase,
    neon: "kpi-teal",
    iconClass: "icon-container-emerald",
    accentClass: "text-white dark:text-teal-400",
    variacao: 0,
  },
  {
    tipo: "Doações",
    descricao: "Família · Amigos",
    mesAtual: 0,
    acumuladoAno: 1_200.00,
    icon: Heart,
    neon: "kpi-teal",
    iconClass: "icon-container-emerald",
    accentClass: "text-white dark:text-teal-400",
    variacao: null,
  },
  {
    tipo: "Bonificações",
    descricao: "Bônus anual · Comissões",
    mesAtual: 0,
    acumuladoAno: 4_500.00,
    icon: Star,
    neon: "kpi-teal",
    iconClass: "icon-container-emerald",
    accentClass: "text-white dark:text-teal-400",
    variacao: null,
  },
  {
    tipo: "Prêmios",
    descricao: "Concursos · Sorteios",
    mesAtual: 0,
    acumuladoAno: 0,
    icon: Trophy,
    neon: "kpi-teal",
    iconClass: "icon-container-emerald",
    accentClass: "text-white dark:text-teal-400",
    variacao: null,
  },
];

const dividasExistentes = [
  { nome: "Financiamento Veículo", parcela: 1240, vencimento: "05", totalDevido: 38400, parcelas: "19/36", cor: "neon-card-rose",   iconClass: "icon-container-rose"   },
  { nome: "Cartão Nubank",         parcela: 890,  vencimento: "12", totalDevido: 890,   parcelas: "1/1",   cor: "neon-card-amber",  iconClass: "icon-container-amber"  },
  { nome: "Empréstimo Pessoal",    parcela: 520,  vencimento: "20", totalDevido: 7280,  parcelas: "6/20",  cor: "neon-card-violet", iconClass: "icon-container-violet" },
];

const spark = (base: number, n = 8) =>
  Array.from({ length: n }, (_, i) => base + (Math.sin(i * 1.2) * base * 0.08));

const scoreFinanceiro = 72;
const saudeCor =
  scoreFinanceiro >= 80 ? "text-emerald-500" :
  scoreFinanceiro >= 60 ? "text-amber-500" : "text-rose-500";
const saudeLabel =
  scoreFinanceiro >= 80 ? "Excelente" : scoreFinanceiro >= 60 ? "Boa" : "Atenção";

const resumoMes = { receitas: 12500, despesas: 8340, saldo: 4160, poupanca: 33.3 };

const metas = [
  { label: "Reserva de Emergência", progresso: 68, meta: 30000, atual: 20400, cor: "text-emerald-500" },
  { label: "Viagem Europa 2027",    progresso: 22, meta: 15000, atual: 3300,  cor: "text-violet-500" },
  { label: "Troca do carro",        progresso: 45, meta: 60000, atual: 27000, cor: "text-amber-500"  },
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
  fontFamily: "'Niramit', sans-serif",
};

interface KpiProps {
  label: string; value: string; sub: string;
  variation?: number | null; sparkData: number[]; sparkColor: string;
  accentClass: string; neonClass: string; solid?: boolean;
}

function KpiCard({ label, value, sub, variation, sparkData, sparkColor, accentClass, neonClass, solid = false }: KpiProps) {
  const isUp = variation != null && variation > 0;
  const TrendIcon = variation == null ? Minus : isUp ? TrendingUp : TrendingDown;

  const labelCls  = solid ? "text-white/70 dark:text-muted-foreground" : "text-muted-foreground";
  const valueCls  = solid ? "text-white dark:text-foreground" : accentClass;
  const subCls    = solid ? "text-white/65 dark:text-muted-foreground" : "text-muted-foreground";
  const trendCls  = solid
    ? "text-white dark:text-emerald-400"
    : (variation == null ? "text-muted-foreground" : isUp ? "text-emerald-500" : "text-rose-500");
  const spark     = solid ? "rgba(255,255,255,0.55)" : sparkColor;

  return (
    <div className={`rounded-xl p-5 ${neonClass} flex flex-col gap-3`}>
      <p className={`text-[11px] uppercase tracking-widest font-semibold ${labelCls}`}>{label}</p>
      <p className={`font-mono-numbers text-number-xl font-bold ${valueCls}`}>{value}</p>
      <div className="flex items-end justify-between">
        <div className="flex flex-col gap-0.5">
          {variation != null && (
            <div className={`flex items-center gap-1 text-xs font-semibold ${trendCls}`}>
              <TrendIcon className="h-3 w-3" />
              <span>{isUp ? "+" : ""}{variation}%</span>
            </div>
          )}
          <span className={`text-[11px] ${subCls}`}>{sub}</span>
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
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors"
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

  const totalDividas = dividasExistentes.reduce((s, d) => s + d.totalDevido, 0);
  const totalRendimentos = rendimentos.reduce((s, r) => s + r.acumuladoAno, 0);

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
          <Badge variant="outline" className="text-xs font-medium">Abril 2026</Badge>
        </div>
      </div>

      {/* ── KPI Row ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Score com anel SVG */}
        <div className="kpi-blue rounded-xl p-5 col-span-2 lg:col-span-1 flex items-center gap-5 animate-fade-in-up animation-delay-50">
          <div className="relative w-20 h-20 shrink-0">
            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none"
                stroke="rgba(255,255,255,0.20)" strokeWidth="2.2" />
              <circle cx="18" cy="18" r="15.9" fill="none"
                stroke="rgba(255,255,255,0.90)" strokeWidth="2.2"
                strokeDasharray={`${scoreFinanceiro} ${100 - scoreFinanceiro}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono-numbers text-xl font-black text-white dark:text-amber-400">{scoreFinanceiro}</span>
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-white/70 dark:text-muted-foreground font-semibold mb-0.5">Score</p>
            <p className="font-semibold text-sm text-white dark:text-foreground">Saúde Financeira</p>
            <p className="text-xs font-bold mt-0.5 text-white/90 dark:text-amber-400">{saudeLabel}</p>
          </div>
        </div>

        <div className="animate-fade-in-up animation-delay-100">
          <KpiCard label="Receitas" value={fmt(resumoMes.receitas)} sub="este mês"
            variation={3.2} sparkData={spark(resumoMes.receitas)}
            sparkColor="hsl(168,76%,42%)" accentClass="text-emerald-600" neonClass="kpi-emerald" solid />
        </div>

        <div className="animate-fade-in-up animation-delay-200">
          <KpiCard label="Despesas" value={fmt(resumoMes.despesas)} sub="este mês"
            variation={-1.8} sparkData={spark(resumoMes.despesas)}
            sparkColor="hsl(0,84%,60%)" accentClass="text-rose-600" neonClass="kpi-rose" solid />
        </div>

        <div className="animate-fade-in-up animation-delay-300">
          <KpiCard label="Poupança" value={`${resumoMes.poupanca}%`} sub={`${fmt(resumoMes.saldo)} guardados`}
            variation={1.4} sparkData={spark(resumoMes.poupanca)}
            sparkColor="hsl(215,82%,62%)" accentClass="text-white" neonClass="kpi-blue" solid />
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
                    <stop offset="5%"  stopColor="hsl(239,84%,62%)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="hsl(239,84%,62%)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gDesp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="hsl(0,84%,60%)" stopOpacity={0.30} />
                    <stop offset="95%" stopColor="hsl(0,84%,60%)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.6} />
                <XAxis dataKey="mes" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11, fontFamily: "'Niramit', sans-serif" }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10, fontFamily: "'Niramit', sans-serif" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), ""]} />
                <Area type="monotone" dataKey="receitas" name="Receitas" stroke="hsl(239,84%,62%)" strokeWidth={2.5} fill="url(#gRec)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                <Area type="monotone" dataKey="despesas" name="Despesas" stroke="hsl(0,84%,60%)" strokeWidth={2.5} fill="url(#gDesp)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="neon-card-violet border-0 shadow-none">
          <CardHeader className="pb-3 pt-5 px-6">
            <CardTitle className="text-sm font-semibold text-foreground">Despesas por Categoria</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center px-4 pb-5">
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
                  <span className="text-[10px] text-muted-foreground truncate">{cat.name}</span>
                  <span className="text-[10px] font-semibold text-foreground ml-auto">
                    {Math.round((cat.value / despesasPorCategoria.reduce((s, c) => s + c.value, 0)) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Rendimentos ────────────────────────────────────────────────────── */}
      <div className="animate-fade-in-up animation-delay-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-base font-semibold text-foreground">Rendimentos</h2>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold badge-success">
              {fmt(totalRendimentos)} no ano
            </span>
          </div>
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
            <Link to="/investimentos">Ver detalhes <ArrowRight className="h-3.5 w-3.5" /></Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {rendimentos.map((r, idx) => (
            <div
              key={r.tipo}
              className={`${r.neon} rounded-xl p-4 space-y-3 animate-fade-in-up`}
              style={{ animationDelay: `${0.05 * idx}s` }}
            >
              {/* Ícone + variação */}
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${r.iconClass}`}>
                  <r.icon className="h-4 w-4" />
                </div>
                {r.variacao != null && r.variacao !== 0 && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${r.variacao > 0 ? "badge-success" : "badge-danger"}`}>
                    {r.variacao > 0 ? "+" : ""}{r.variacao}%
                  </span>
                )}
              </div>

              {/* Labels */}
              <div>
                <p className="text-[12px] font-bold text-foreground leading-tight">{r.tipo}</p>
                <p className="text-[10px] text-muted-foreground leading-tight truncate mt-0.5">{r.descricao}</p>
              </div>

              {/* Valores */}
              <div className="space-y-1.5 border-t border-border/40 pt-2.5">
                <div className="flex justify-between items-baseline gap-1">
                  <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">Este mês</span>
                  <span className={`font-mono-numbers text-xs font-bold ${r.mesAtual > 0 ? r.accentClass : "text-muted-foreground/60"}`}>
                    {r.mesAtual > 0 ? fmt(r.mesAtual) : "—"}
                  </span>
                </div>
                <div className="flex justify-between items-baseline gap-1">
                  <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">No ano</span>
                  <span className={`font-mono-numbers text-xs font-semibold ${r.acumuladoAno > 0 ? "text-foreground" : "text-muted-foreground/40"}`}>
                    {r.acumuladoAno > 0 ? fmt(r.acumuladoAno) : "—"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Dívidas ────────────────────────────────────────────────────────── */}
      <div className="animate-fade-in-up animation-delay-400">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-base font-semibold text-foreground">Dívidas Existentes</h2>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold badge-danger">
              {fmt(totalDividas)} total
            </span>
          </div>
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
            <Link to="/dividas">Ver todas <ArrowRight className="h-3.5 w-3.5" /></Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {dividasExistentes.map((d, idx) => (
            <div
              key={d.nome}
              className={`rounded-xl p-5 ${d.cor} animate-fade-in-up`}
              style={{ animationDelay: `${0.08 * idx}s` }}
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${d.iconClass}`}>
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-semibold leading-tight text-foreground">{d.nome}</p>
                </div>
                <Badge variant="outline" className="text-[10px] shrink-0 font-semibold">{d.parcelas}</Badge>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Parcela mensal</span>
                  <span className="font-mono-numbers text-sm font-bold text-foreground">{fmt(d.parcela)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Vencimento</span>
                  <span className="text-xs font-semibold">Dia {d.vencimento}</span>
                </div>
                <div className="flex justify-between items-center pt-2 mt-1 border-t border-border/40">
                  <span className="text-xs text-muted-foreground">Total devido</span>
                  <span className="font-mono-numbers text-sm font-bold text-rose-500">{fmt(d.totalDevido)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── CTA Importar ───────────────────────────────────────────────────── */}
      <div className="neon-card rounded-xl p-5 flex items-center gap-5 animate-fade-in-up animation-delay-400">
        <div className="w-12 h-12 rounded-xl icon-container-primary flex items-center justify-center shrink-0">
          <FileUp className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground">Importe seus extratos</p>
          <p className="text-xs text-muted-foreground mt-0.5">PDF, CSV ou Excel — banco e cartão de crédito</p>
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
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Atual</p>
                  <p className="font-mono-numbers text-xs font-bold text-foreground mt-0.5">{fmt(meta.atual)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Meta</p>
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
