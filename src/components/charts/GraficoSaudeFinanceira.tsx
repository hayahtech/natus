import { useMemo } from "react";
import { RadialBarChart, RadialBar, ResponsiveContainer } from "recharts";

interface GraficoSaudeFinanceiraProps {
  score: number; // 0–100
  height?: number;
}

function getScoreConfig(score: number) {
  if (score >= 80) return { cor: "hsl(168,76%,42%)", label: "Excelente", emoji: "🏆" };
  if (score >= 60) return { cor: "hsl(168,70%,48%)", label: "Boa",       emoji: "✅" };
  if (score >= 40) return { cor: "hsl(38,100%,58%)", label: "Regular",   emoji: "⚠️" };
  if (score >= 20) return { cor: "hsl(20,90%,55%)",  label: "Atenção",   emoji: "🔶" };
  return             { cor: "hsl(0,72%,55%)",         label: "Crítica",   emoji: "🚨" };
}

export function GraficoSaudeFinanceira({ score, height = 200 }: GraficoSaudeFinanceiraProps) {
  const config = useMemo(() => getScoreConfig(score), [score]);

  const dados = [
    { name: "score", value: score, fill: config.cor },
    { name: "restante", value: 100 - score, fill: "hsl(var(--muted))" },
  ];

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height={height}>
          <RadialBarChart
            cx="50%"
            cy="55%"
            innerRadius="65%"
            outerRadius="85%"
            startAngle={180}
            endAngle={0}
            data={dados}
            barSize={18}
          >
            <RadialBar dataKey="value" cornerRadius={8} background={{ fill: "hsl(var(--muted))" }} />
          </RadialBarChart>
        </ResponsiveContainer>

        {/* Score no centro */}
        <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ top: "8%" }}>
          <span className="text-3xl font-bold font-display" style={{ color: config.cor }}>
            {score}
          </span>
          <span className="text-xs text-muted-foreground font-medium">/100</span>
        </div>
      </div>

      <div className="text-center">
        <p className="font-semibold text-sm" style={{ color: config.cor }}>
          {config.emoji} {config.label}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">Score de saúde financeira</p>
      </div>
    </div>
  );
}
