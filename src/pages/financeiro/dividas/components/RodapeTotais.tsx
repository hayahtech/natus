import { fmt } from "@/lib/format";
import { residual } from "../utils";
import type { Divida } from "../types";

export function RodapeTotais({ dividas }: { dividas: Divida[] }) {
  if (dividas.length === 0) return null;
  const ativas = dividas.filter(d => !d.pago);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground">
      <span>{ativas.length} dívida(s) ativa(s) exibida(s)</span>
      <div className="flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
        <span>
          Mensal: <strong className="text-foreground">{fmt(ativas.reduce((s, d) => s + d.parcela, 0))}</strong>
        </span>
        <span>
          Residual: <strong className="text-foreground">{fmt(ativas.reduce((s, d) => s + residual(d), 0))}</strong>
        </span>
      </div>
    </div>
  );
}
