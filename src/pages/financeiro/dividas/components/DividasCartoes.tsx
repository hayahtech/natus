import { fmt } from "@/lib/format";
import { CheckCircle2, Calendar } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { TIPO_CORES, TIPO_LABELS, type Divida } from "../types";
import { detalhesDivida, residual, urgClass } from "../utils";
import { DividaAcoes } from "./DividaAcoes";

interface Props {
  dividas: Divida[];
  onTogglePago: (id: string) => void;
  onEditar: (d: Divida) => void;
  onExcluir: (id: string) => void;
}

/** Versão em cartões da tabela, para telas abaixo de md. */
export function DividasCartoes({ dividas, onTogglePago, onEditar, onExcluir }: Props) {
  if (dividas.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        <CheckCircle2 className="h-8 w-8 text-success mx-auto mb-2" />
        Nenhuma dívida encontrada.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {dividas.map(d => {
        const { temParcelas, restantes, progresso, dias } = detalhesDivida(d);
        return (
          <li key={d.id} className={`p-4 space-y-3 ${d.pago ? "opacity-50" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground text-sm break-words">
                  <span className={d.pago ? "line-through text-muted-foreground" : ""}>{d.descricao}</span>
                </p>
                {d.banco && <p className="text-xs text-muted-foreground mt-0.5">{d.banco}</p>}
              </div>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${TIPO_CORES[d.tipo]}`}>
                {TIPO_LABELS[d.tipo]}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <p className="text-muted-foreground">Parcela</p>
                <p className="font-mono-numbers text-sm font-semibold text-foreground">{fmt(d.parcela)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Residual</p>
                <p className="font-mono-numbers text-sm font-semibold text-foreground">{fmt(residual(d))}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Vencimento</p>
                <p className="flex items-center gap-1 font-medium text-foreground">
                  <Calendar className="h-3 w-3 text-muted-foreground" /> {d.diaVencimento}
                  <span className={urgClass(dias)}>({dias === 0 ? "Hoje" : `${dias}d`})</span>
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Juros</p>
                {d.taxaJuros > 0 ? (
                  <p className="text-destructive font-medium tabular-nums">{d.taxaJuros}%</p>
                ) : (
                  <p className="text-success">Sem juros</p>
                )}
              </div>
              {temParcelas && (
                <>
                  <div>
                    <p className="text-muted-foreground">Parcelas</p>
                    <p className="tabular-nums text-foreground">
                      <span className="text-success font-medium">{d.parcelaAtual}</span> / {d.parcelasTotal}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Restam</p>
                    <p className={`tabular-nums ${restantes > 0 ? "text-warning font-medium" : "text-success font-medium"}`}>{restantes}</p>
                  </div>
                </>
              )}
            </div>

            {temParcelas ? (
              <div className="space-y-1">
                <Progress value={progresso} className="h-1.5" />
                <p className="text-xs text-muted-foreground tabular-nums">{progresso.toFixed(0)}% concluído</p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Fatura rotativa</p>
            )}

            <div className="flex justify-end">
              <DividaAcoes divida={d} onTogglePago={onTogglePago} onEditar={onEditar} onExcluir={onExcluir} grande />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
