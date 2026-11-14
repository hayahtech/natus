import { Filter } from "lucide-react";
import { TIPO_LABELS, type TipoDivida } from "../types";

interface Props {
  filtro: "todas" | TipoDivida;
  onFiltro: (f: "todas" | TipoDivida) => void;
  mostrarPagas: boolean;
  onTogglePagas: () => void;
}

export function FiltrosDividas({ filtro, onFiltro, mostrarPagas, onTogglePagas }: Props) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      {(["todas", "cartao", "financiamento", "emprestimo", "boleto"] as const).map(f => (
        <button
          key={f}
          onClick={() => onFiltro(f)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            filtro === f
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:border-primary/40"
          }`}
        >
          {f === "todas" ? "Todas" : TIPO_LABELS[f]}
        </button>
      ))}
      <button
        onClick={onTogglePagas}
        className={`ml-auto px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
          mostrarPagas
            ? "border-success bg-success/10 text-success"
            : "border-border text-muted-foreground hover:border-success/40"
        }`}
      >
        {mostrarPagas ? "Ocultar quitadas" : "Mostrar quitadas"}
      </button>
    </div>
  );
}
