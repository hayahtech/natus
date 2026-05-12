import { useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Sector,
} from "recharts";
import { fmt } from "@/lib/format";

interface Categoria {
  name: string;
  value: number;
}

const CORES_PADRAO = [
  "hsl(239,84%,62%)",
  "hsl(262,80%,64%)",
  "hsl(38,100%,58%)",
  "hsl(168,76%,42%)",
  "hsl(330,75%,60%)",
  "hsl(215,20%,55%)",
  "hsl(20,90%,55%)",
  "hsl(280,75%,58%)",
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function RenderActiveShape(props: any) {
  const {
    cx, cy, innerRadius, outerRadius, startAngle, endAngle,
    fill, payload, percent, value,
  } = props;

  return (
    <g>
      <text x={cx} y={cy - 12} textAnchor="middle" fill="currentColor" className="text-sm font-semibold fill-foreground">
        {payload.name}
      </text>
      <text x={cx} y={cy + 8} textAnchor="middle" fill="currentColor" className="text-xs fill-muted-foreground">
        {fmt(value)}
      </text>
      <text x={cx} y={cy + 26} textAnchor="middle" fill="currentColor" className="text-xs fill-muted-foreground">
        {(percent * 100).toFixed(1)}%
      </text>
      <Sector
        cx={cx} cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx} cy={cy}
        innerRadius={outerRadius + 12}
        outerRadius={outerRadius + 16}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    </g>
  );
}

interface GraficoCategoriaProps {
  dados: Categoria[];
  cores?: string[];
  height?: number;
  interactive?: boolean;
}

export function GraficoCategoria({
  dados,
  cores = CORES_PADRAO,
  height = 260,
  interactive = true,
}: GraficoCategoriaProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const total = dados.reduce((s, d) => s + d.value, 0);

  return (
    <div className="flex flex-col lg:flex-row items-center gap-4">
      <ResponsiveContainer width="100%" height={height} className="flex-shrink-0" style={{ maxWidth: 260 }}>
        <PieChart>
          <Pie
            activeIndex={interactive ? activeIndex : undefined}
            activeShape={interactive ? RenderActiveShape : undefined}
            data={dados}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={100}
            dataKey="value"
            onMouseEnter={(_, index) => interactive && setActiveIndex(index)}
          >
            {dados.map((_, i) => (
              <Cell key={i} fill={cores[i % cores.length]} />
            ))}
          </Pie>
          {!interactive && <Tooltip formatter={(v: number) => [fmt(v), "Valor"]} />}
        </PieChart>
      </ResponsiveContainer>

      {/* Legenda lateral */}
      <ul className="flex-1 space-y-2 w-full">
        {dados.map((item, i) => {
          const pct = total > 0 ? (item.value / total) * 100 : 0;
          return (
            <li
              key={item.name}
              className={[
                "flex items-center justify-between gap-3 rounded-md px-3 py-1.5 text-sm transition-colors cursor-pointer",
                interactive && activeIndex === i ? "bg-muted" : "hover:bg-muted/50",
              ].join(" ")}
              onMouseEnter={() => interactive && setActiveIndex(i)}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: cores[i % cores.length] }}
                />
                <span className="truncate text-foreground">{item.name}</span>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className="text-muted-foreground text-xs w-10 text-right">{pct.toFixed(1)}%</span>
                <span className="font-semibold font-mono text-xs">{fmt(item.value)}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
