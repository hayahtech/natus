import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { fmt } from "@/lib/format";

interface PontoMensal {
  mes: string;
  receitas: number;
  despesas: number;
  saldo?: number;
}

interface TooltipCustomProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

function TooltipCustom({ active, payload, label }: TooltipCustomProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card/95 shadow-lg p-3 text-sm space-y-1.5 min-w-[160px]">
      <p className="font-semibold text-foreground">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <span style={{ color: p.color }} className="font-medium capitalize">{p.name}</span>
          <span className="font-mono font-semibold">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

interface GraficoTendenciaProps {
  dados: PontoMensal[];
  mostrarSaldo?: boolean;
  height?: number;
}

export function GraficoTendencia({ dados, mostrarSaldo = false, height = 250 }: GraficoTendenciaProps) {
  const dadosComSaldo = dados.map(d => ({
    ...d,
    saldo: d.receitas - d.despesas,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={dadosComSaldo} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="gradReceitas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(168,76%,42%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(168,76%,42%)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradDespesas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(0,72%,55%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(0,72%,55%)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradSaldo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(239,84%,62%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(239,84%,62%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis dataKey="mes" tick={{ fontSize: 12 }} className="text-muted-foreground" />
        <YAxis
          tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
          tick={{ fontSize: 11 }}
          className="text-muted-foreground"
          width={52}
        />
        <Tooltip content={<TooltipCustom />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area
          type="monotone"
          dataKey="receitas"
          name="Receitas"
          stroke="hsl(168,76%,42%)"
          strokeWidth={2}
          fill="url(#gradReceitas)"
        />
        <Area
          type="monotone"
          dataKey="despesas"
          name="Despesas"
          stroke="hsl(0,72%,55%)"
          strokeWidth={2}
          fill="url(#gradDespesas)"
        />
        {mostrarSaldo && (
          <Area
            type="monotone"
            dataKey="saldo"
            name="Saldo"
            stroke="hsl(239,84%,62%)"
            strokeWidth={2}
            strokeDasharray="5 3"
            fill="url(#gradSaldo)"
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}
