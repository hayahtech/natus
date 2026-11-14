import { fmt } from "@/lib/format";
import { CheckCircle2, Calendar } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TIPO_CORES, TIPO_LABELS, type Divida } from "../types";
import { detalhesDivida, residual, urgClass } from "../utils";
import { DividaAcoes } from "./DividaAcoes";

interface Props {
  dividas: Divida[];
  onTogglePago: (id: string) => void;
  onEditar: (d: Divida) => void;
  onExcluir: (id: string) => void;
}

export function DividasTabela({ dividas, onTogglePago, onEditar, onExcluir }: Props) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground w-[180px]">Descrição</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Banco/Credor</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Tipo</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground text-right">Parcela</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground text-center">Qtde</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground text-center">Pagas</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground text-center">Restam</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground text-right">Residual</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground text-center">Venc.</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground text-center">Juros</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground min-w-[100px]">Progresso</TableHead>
            <TableHead className="text-xs uppercase tracking-wider font-semibold text-muted-foreground text-center">Ações</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {dividas.length === 0 && (
            <TableRow>
              <TableCell colSpan={12} className="text-center py-12 text-muted-foreground text-sm">
                <CheckCircle2 className="h-8 w-8 text-success mx-auto mb-2" />
                Nenhuma dívida encontrada.
              </TableCell>
            </TableRow>
          )}

          {dividas.map(d => {
            const { temParcelas, restantes, progresso, dias } = detalhesDivida(d);

            return (
              <TableRow
                key={d.id}
                className={`border-border transition-colors ${d.pago ? "opacity-50" : "hover:bg-muted/30"}`}
              >
                {/* Descrição */}
                <TableCell className="font-medium text-foreground text-sm py-3">
                  <span className={d.pago ? "line-through text-muted-foreground" : ""}>{d.descricao}</span>
                </TableCell>

                {/* Banco */}
                <TableCell className="text-sm text-muted-foreground py-3">{d.banco}</TableCell>

                {/* Tipo */}
                <TableCell className="py-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TIPO_CORES[d.tipo]}`}>
                    {TIPO_LABELS[d.tipo]}
                  </span>
                </TableCell>

                {/* Parcela */}
                <TableCell className="text-sm font-semibold text-foreground text-right py-3 tabular-nums">
                  {fmt(d.parcela)}
                </TableCell>

                {/* Qtde total */}
                <TableCell className="text-sm text-center text-muted-foreground py-3 tabular-nums">
                  {temParcelas ? d.parcelasTotal : "—"}
                </TableCell>

                {/* Pagas */}
                <TableCell className="text-sm text-center py-3 tabular-nums">
                  {temParcelas ? (
                    <span className="text-success font-medium">{d.parcelaAtual}</span>
                  ) : "—"}
                </TableCell>

                {/* Restantes */}
                <TableCell className="text-sm text-center py-3 tabular-nums">
                  {temParcelas ? (
                    <span className={restantes > 0 ? "text-warning font-medium" : "text-success font-medium"}>
                      {restantes}
                    </span>
                  ) : "—"}
                </TableCell>

                {/* Residual */}
                <TableCell className="text-sm font-semibold text-right py-3 tabular-nums text-foreground">
                  {fmt(residual(d))}
                </TableCell>

                {/* Vencimento */}
                <TableCell className="text-center py-3">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-xs font-medium text-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-muted-foreground" /> {d.diaVencimento}
                    </span>
                    <span className={`text-xs ${urgClass(dias)}`}>
                      {dias === 0 ? "Hoje" : `${dias}d`}
                    </span>
                  </div>
                </TableCell>

                {/* Juros */}
                <TableCell className="text-sm text-center py-3">
                  {d.taxaJuros > 0 ? (
                    <span className="text-destructive font-medium tabular-nums">{d.taxaJuros}%</span>
                  ) : (
                    <span className="text-success text-xs">Sem juros</span>
                  )}
                </TableCell>

                {/* Progresso */}
                <TableCell className="py-3 min-w-[100px]">
                  {temParcelas ? (
                    <div className="space-y-1">
                      <Progress value={progresso} className="h-1.5" />
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {progresso.toFixed(0)}% concluído
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">Fatura rotativa</span>
                  )}
                </TableCell>

                {/* Ações */}
                <TableCell className="py-3">
                  <DividaAcoes divida={d} onTogglePago={onTogglePago} onEditar={onEditar} onExcluir={onExcluir} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
