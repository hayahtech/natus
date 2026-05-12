import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ReferenceLine,
} from "recharts";
import { fmt } from "@/lib/format";
import { getMonthName } from "@/lib/format";

interface PontoHistorico {
  mes: string;  // "AAAA-MM"
  despesas: number;
  receitas: number;
}

interface GraficoPrevisaoProps {
  historico: PontoHistorico[];
  mesesPrevisao?: number;
  height?: number;
}

/** Calcula média móvel simples dos últimos N valores. */
function mediaSimplesMovel(valores: number[], janela: number): number {
  const slice = valores.slice(-janela);
  return slice.length ? slice.reduce((s, v) => s + v, 0) / slice.length : 0;
}

export function GraficoPrevisao({ historico, mesesPrevisao = 3, height = 280 }: GraficoPrevisaoProps) {
  const despesasHist = historico.map(h => h.despesas);
  const receitasHist = historico.map(h => h.receitas);

  // Média móvel dos últimos 3 meses reais
  const prevDespesas = mediaSimplesMovel(despesasHist, 3);
  const prevReceitas = mediaSimplesMovel(receitasHist, 3);

  const hoje = new Date();
  const pontosFuturos = Array.from({ length: mesesPrevisao }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() + i + 1, 1);
    return {
      mes: `${getMonthName(d.getMonth())}/${String(d.getFullYear()).slice(2)}`,
      despesasPrev: Math.round(prevDespesas),
      receitasPrev: Math.round(prevReceitas),
      previsao: true,
    };
  });

  const dadosCompletos = [
    ...historico.map(h => {
      const [ano, m] = h.mes.split("-");
      return {
        mes: `${getMonthName(Number(m) - 1)}/${String(ano).slice(2)}`,
        despesas: h.despesas,
        receitas: h.receitas,
      };
    }),
    ...pontosFuturos,
  ];

  const separadorIdx = historico.length - 0.5;

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground text-right pr-2">
        Previsão baseada em média dos últimos 3 meses
      </p>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={dadosCompletos} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
          <YAxis
            tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
            tick={{ fontSize: 11 }}
            width={52}
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              fmt(value),
              name === "receitas" || name === "receitasPrev" ? "Receitas" : "Despesas",
            ]}
          />
          <Legend
            formatter={(value) =>
              value.includes("Prev") ? `${value.replace("Prev", "")} (prev.)` : value
            }
            wrapperStyle={{ fontSize: 12 }}
          />
          <ReferenceLine x={separadorIdx} stroke="hsl(var(--border))" strokeDasharray="4 2" label={{ value: "Hoje", position: "top", fontSize: 10 }} />
          <Bar dataKey="receitas" name="receitas" fill="hsl(168,76%,42%)" fillOpacity={0.8} radius={[3, 3, 0, 0]} />
          <Bar dataKey="despesas" name="despesas" fill="hsl(0,72%,55%)" fillOpacity={0.8} radius={[3, 3, 0, 0]} />
          <Line type="monotone" dataKey="receitasPrev" name="receitasPrev" stroke="hsl(168,76%,42%)" strokeDasharray="5 3" strokeWidth={2} dot={{ r: 4 }} />
          <Line type="monotone" dataKey="despesasPrev" name="despesasPrev" stroke="hsl(0,72%,55%)" strokeDasharray="5 3" strokeWidth={2} dot={{ r: 4 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
