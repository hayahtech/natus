import { fmt } from "@/lib/format";
import { useMemo } from "react";
import { useTransacoes } from "@/hooks/useTransacoes";
import { useContas } from "@/hooks/useContas";
import { useMetas } from "@/hooks/useMetas";
import { useRegistros } from "@/hooks/useRegistros";
import { calcularSaude, PESOS, type ChaveArea, type DividaSaude, type InvestimentoSaude, type SeguroSaude } from "@/lib/saude";
import { useProfile } from "@/contexts/ProfileContext";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Heart, ArrowRight, Shield, PiggyBank, Wallet, BarChart3, Target } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";


interface Dimension {
  key: ChaveArea;
  label: string;
  shortLabel: string;
  weight: number;
  score: number | null;
  base: string;
  icon: React.ReactNode;
  description: string;
  levels: string[];
}

interface ActionItem {
  dimension: string;
  impact: number;
  description: string;
  route: string;
  buttonLabel: string;
}

type ComId = { id: string };

export default function SaudeFinanceira() {
  const { isEmpresarial } = useProfile();
  const navigate = useNavigate();

  const { data: transacoes = [], isLoading: l1 } = useTransacoes();
  const { data: contas = [], isLoading: l2 } = useContas();
  const { data: metas = [], isLoading: l3 } = useMetas();
  const { itens: dividas, isLoading: l4 } = useRegistros<DividaSaude & ComId>("divida");
  const { itens: investimentos, isLoading: l5 } = useRegistros<InvestimentoSaude & ComId>("investimento");
  const { itens: seguros, isLoading: l6 } = useRegistros<SeguroSaude & ComId>("seguro");
  const carregando = l1 || l2 || l3 || l4 || l5 || l6;

  const saude = useMemo(
    () => calcularSaude({ hoje: new Date(), transacoes, contas, metas, dividas, investimentos, seguros }),
    [transacoes, contas, metas, dividas, investimentos, seguros],
  );

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Heart className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold text-foreground">Saúde Financeira</h2>
        <p className="text-muted-foreground text-center max-w-md">Disponível apenas no perfil Pessoal.</p>
      </div>
    );
  }

  const areaDe = (k: ChaveArea) => {
    const a = saude.areas.find((x) => x.key === k)!;
    return { score: a.score, base: a.base };
  };
  const nivel = (score: number) => score >= 90 ? 4 : score >= 75 ? 3 : score >= 50 ? 2 : score >= 25 ? 1 : 0;

  const dimensions: Dimension[] = [
    { key: "reserva", label: "Reserva de Emergência", shortLabel: "Reserva", weight: PESOS.reserva, ...areaDe("reserva"), icon: <Shield className="h-5 w-5" />,
      description: "Meses de despesas guardados como colchão de segurança",
      levels: ["Sem reserva", "Menos de 1 mês", "1 a 3 meses", "3 a 6 meses", "6+ meses"] },
    { key: "divida", label: "Controle de Dívidas", shortLabel: "Dívidas", weight: PESOS.divida, ...areaDe("divida"), icon: <Wallet className="h-5 w-5" />,
      description: "Percentual da renda comprometido com parcelas",
      levels: [">50% da renda", "30 a 50%", "15 a 30%", "Até 15%", "Sem dívidas"] },
    { key: "poupanca", label: "Poupança Mensal", shortLabel: "Poupança", weight: PESOS.poupanca, ...areaDe("poupanca"), icon: <PiggyBank className="h-5 w-5" />,
      description: "Percentual da renda que você poupa mensalmente",
      levels: ["Não poupa", "Menos de 5%", "5 a 10%", "10 a 20%", "20%+"] },
    { key: "investimento", label: "Investimentos", shortLabel: "Investimentos", weight: PESOS.investimento, ...areaDe("investimento"), icon: <BarChart3 className="h-5 w-5" />,
      description: "Diversificação e regularidade dos investimentos",
      levels: ["Sem investimentos", "Começando", "Apenas poupança", "Sem diversificação", "Diversificado"] },
    { key: "planejamento", label: "Planejamento", shortLabel: "Planejamento", weight: PESOS.planejamento, ...areaDe("planejamento"), icon: <Target className="h-5 w-5" />,
      description: "Orçamento, metas e plano de aposentadoria",
      levels: ["Sem planejamento", "Acompanha gastos", "Tem orçamento", "Orçamento + metas", "Completo"] },
    { key: "protecao", label: "Proteção", shortLabel: "Proteção", weight: PESOS.protecao, ...areaDe("protecao"), icon: <Shield className="h-5 w-5" />,
      description: "Seguros de vida, saúde e bens",
      levels: ["Sem proteção", "Parcial", "Apenas saúde", "Saúde + vida", "Completa"] },
  ];

  const totalScore = saude.total ?? 0;

  const getScoreColor = (score: number) => {
    if (score >= 90) return "149 62% 20%";
    if (score >= 75) return "149 62% 26%";
    if (score >= 60) return "45 90% 45%";
    if (score >= 40) return "37 100% 50%";
    return "0 72% 50%";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return { label: "Excelente", msg: "Parabéns! Sua saúde financeira é exemplar. Continue assim! 🏆" };
    if (score >= 75) return { label: "Boa saúde financeira", msg: "Você está no caminho certo! Continue assim. 💪" };
    if (score >= 60) return { label: "Em desenvolvimento", msg: "Bom progresso! Algumas melhorias podem fazer diferença. 📈" };
    if (score >= 40) return { label: "Atenção necessária", msg: "Alguns pontos precisam de atenção. Veja as sugestões abaixo. ⚠️" };
    return { label: "Situação crítica", msg: "É hora de agir. Comece pelas ações de maior impacto abaixo. 🚨" };
  };

  const scoreInfo = getScoreLabel(totalScore);
  const scoreColor = getScoreColor(totalScore);

  // Radar data
  const radarData = dimensions.map(d => ({ subject: d.shortLabel, score: d.score ?? 0, fullMark: 100 }));

  // Action items sorted by impact
  // Ganho no total = pontos que faltam até 100 × peso da área.
  const actions: ActionItem[] = [];
  const add = (k: ChaveArea, item: Omit<ActionItem, "impact">) => {
    const sc = dimensions.find(d => d.key === k)!.score;
    const impact = sc === null ? 0 : Math.round((100 - sc) * PESOS[k] / 100);
    if (impact > 0) actions.push({ ...item, impact });
  };
  add("reserva", { dimension: "Reserva", description: "Junte o equivalente a 6 meses de despesas em conta corrente ou poupança", route: "/metas", buttonLabel: "Criar meta" });
  add("divida", { dimension: "Dívidas", description: "Reduza as parcelas para menos de 15% da renda, começando pelas de juros mais altos", route: "/dividas", buttonLabel: "Ver dívidas" });
  add("poupanca", { dimension: "Poupança", description: "Faça sobrar pelo menos 20% da renda todo mês", route: "/orcamento-familiar", buttonLabel: "Ver orçamento" });
  add("investimento", { dimension: "Investimentos", description: "Registre seus investimentos, diversifique em 3+ classes e defina um aporte mensal", route: "/investimentos", buttonLabel: "Ver investimentos" });
  add("planejamento", { dimension: "Planejamento", description: "Lance as movimentações todo mês e crie metas com aporte, incluindo a aposentadoria", route: "/metas", buttonLabel: "Ver metas" });
  add("protecao", { dimension: "Proteção", description: "Cadastre seguros de saúde, vida e bens, e mantenha as apólices em dia", route: "/protecao-garantias", buttonLabel: "Ver proteção" });
  actions.sort((a, b) => b.impact - a.impact);

  // Gauge drawing
  const gaugeRadius = 120;
  const gaugeStroke = 16;
  const gaugeCircumference = Math.PI * gaugeRadius; // semicircle
  const gaugeFill = (totalScore / 100) * gaugeCircumference;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Saúde Financeira</h1>
          <p className="text-muted-foreground">Diagnóstico completo da sua vida financeira</p>
        </div>
      </div>

      <HeroCard
        variant="rose-fuchsia"
        label="Score de saúde financeira"
        value={carregando ? "…" : saude.total === null ? "—" : `${totalScore} / 100`}
        badges={[
          saude.total === null ? "Sem dados suficientes" : scoreInfo.label,
          `${saude.areas.filter(a => a.score !== null).length} de 6 áreas avaliadas`,
        ]}
      />

      {/* Score Gauge */}
      <Card>
        <CardContent className="pt-8 pb-6">
          <div className="flex flex-col items-center">
            <div className="relative" style={{ width: 280, height: 160 }}>
              <svg width="280" height="160" viewBox="0 0 280 160">
                {/* Background arc */}
                <path
                  d="M 20 150 A 120 120 0 0 1 260 150"
                  fill="none"
                  stroke="hsl(var(--secondary))"
                  strokeWidth={gaugeStroke}
                  strokeLinecap="round"
                />
                {/* Score arc */}
                <path
                  d="M 20 150 A 120 120 0 0 1 260 150"
                  fill="none"
                  stroke={`hsl(${scoreColor})`}
                  strokeWidth={gaugeStroke}
                  strokeLinecap="round"
                  strokeDasharray={`${gaugeFill} ${gaugeCircumference}`}
                  className="transition-all duration-700"
                />
                {/* Score text */}
                <text x="140" y="120" textAnchor="middle" className="text-5xl font-bold" fill={`hsl(${scoreColor})`} fontSize="52">{totalScore}</text>
                <text x="140" y="148" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="13">de 100 pontos</text>
              </svg>
            </div>
            <Badge className="text-sm px-4 py-1 mt-2" style={{ background: `hsl(${scoreColor})`, color: "white" }}>
              {scoreInfo.label}
            </Badge>
            <p className="text-muted-foreground text-center mt-2 max-w-md">{scoreInfo.msg}</p>
          </div>
        </CardContent>
      </Card>

      {/* Radar + Dimensions */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Dimensões Avaliadas</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={360}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="75%">
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="subject" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Score" dataKey="score" stroke={`hsl(${scoreColor})`} fill={`hsl(${scoreColor} / 0.2)`} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Detalhamento por Dimensão</CardTitle><CardDescription>Cada área vai de 1 a 100, calculada a partir dos seus dados</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            {dimensions.map((dim) => {
              return (
                <div key={dim.key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {dim.icon}
                      <span className="text-sm font-medium text-foreground">{dim.label}</span>
                      <Badge variant="outline" className="text-[10px]">Peso {dim.weight}%</Badge>
                    </div>
                    <span className="text-sm font-bold" style={{ color: dim.score === null ? undefined : `hsl(${getScoreColor(dim.score)})` }}>{dim.score ?? "—"}</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${dim.score ?? 0}%`, background: dim.score === null ? undefined : `hsl(${getScoreColor(dim.score)})` }} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {dim.score === null ? dim.base : `${dim.levels[nivel(dim.score)]} · ${dim.base}`}
                  </p>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Action Plan */}
      {actions.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">🎯 Plano de Ação Personalizado</CardTitle><CardDescription>Ações ordenadas por impacto no seu score</CardDescription></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {actions.map((action, idx) => (
                <div key={idx} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted/80 transition-colors">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm" style={{ background: `hsl(${getScoreColor(100 - action.impact * 3)} / 0.15)`, color: `hsl(${getScoreColor(100 - action.impact * 3)})` }}>
                    +{action.impact}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">{action.dimension}</Badge>
                      <span className="text-xs text-muted-foreground">+{action.impact} pontos no score</span>
                    </div>
                    <p className="text-sm text-foreground mt-0.5">{action.description}</p>
                  </div>
                  <Button size="sm" variant="outline" className="gap-1 flex-shrink-0" onClick={() => navigate(action.route)}>
                    {action.buttonLabel} <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  );
}
