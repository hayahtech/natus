import { CheckCircle2, Pencil, Trash2 } from "lucide-react";
import type { Divida } from "../types";

interface Props {
  divida: Divida;
  onTogglePago: (id: string) => void;
  onEditar: (d: Divida) => void;
  onExcluir: (id: string) => void;
  /** alvo de toque maior (cartões no celular) */
  grande?: boolean;
}

export function DividaAcoes({ divida: d, onTogglePago, onEditar, onExcluir, grande }: Props) {
  const tam = grande ? "w-9 h-9" : "w-7 h-7";
  const tituloPago = d.pago ? "Marcar como pendente" : "Marcar como pago";
  return (
    <div className="flex items-center justify-center gap-1">
      {/* Marcar pago/pendente */}
      <button
        onClick={() => onTogglePago(d.id)}
        title={tituloPago}
        aria-label={tituloPago}
        className={`${tam} rounded-lg flex items-center justify-center transition-all ${
          d.pago
            ? "bg-success/15 text-success hover:bg-success/25"
            : "bg-muted text-muted-foreground hover:bg-success/15 hover:text-success"
        }`}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
      </button>

      {/* Editar */}
      <button
        onClick={() => onEditar(d)}
        title="Editar"
        aria-label="Editar dívida"
        className={`${tam} rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary/15 hover:text-primary transition-all`}
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>

      {/* Excluir */}
      <button
        onClick={() => onExcluir(d.id)}
        title="Excluir"
        aria-label="Excluir dívida"
        className={`${tam} rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-all`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
