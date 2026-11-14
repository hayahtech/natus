import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { classColors, fmtPct, type Investment } from "../types";

interface Props {
  investment: Investment | null;
  onClose: () => void;
}

export function InvestmentDetailDialog({ investment, onClose }: Props) {
  return (
    <Dialog open={!!investment} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        {investment &&
          (() => {
            const inv = investment;
            const ret = inv.current_value - inv.applied_value;
            const retPct = inv.applied_value > 0 ? (ret / inv.applied_value) * 100 : 0;
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    {inv.name}
                    <Badge
                      variant="outline"
                      style={{
                        borderColor: `hsl(${classColors[inv.classe] || "var(--muted-foreground)"})`,
                        color: `hsl(${classColors[inv.classe] || "var(--muted-foreground)"})`,
                      }}
                    >
                      {inv.subclasse}
                    </Badge>
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Instituição</p>
                      <p className="font-medium text-foreground">{inv.institution}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Indexador</p>
                      <p className="font-medium text-foreground">
                        {inv.indexador} • {inv.contracted_rate}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Aplicado</p>
                      <p className="font-medium text-foreground">{fmt(inv.applied_value)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Valor atual</p>
                      <p className="font-medium text-foreground">{fmt(inv.current_value)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Rentabilidade</p>
                      <p className={cn("font-medium", ret >= 0 ? "text-primary" : "text-destructive")}>
                        {fmt(ret)} ({fmtPct(retPct)})
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Liquidez</p>
                      <p className="font-medium text-foreground">{inv.liquidity}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Vencimento</p>
                      <p className="font-medium text-foreground">
                        {inv.maturity_date ? format(parseISO(inv.maturity_date), "dd/MM/yyyy") : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">IR</p>
                      <p className="font-medium text-foreground">{inv.ir_type}</p>
                    </div>
                  </div>
                  {inv.auto_aporte && (
                    <Badge variant="secondary">
                      Aporte automático: {fmt(inv.aporte_monthly)}/mês (dia {inv.aporte_day})
                    </Badge>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-foreground mb-2">Movimentações</p>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead className="text-right">Valor</TableHead>
                          <TableHead className="text-right">Saldo</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...inv.movements].reverse().map((mov, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{format(parseISO(mov.date), "dd/MM/yyyy")}</TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  mov.type === "aporte"
                                    ? "default"
                                    : mov.type === "resgate"
                                      ? "destructive"
                                      : "secondary"
                                }
                                className="text-xs"
                              >
                                {mov.type === "aporte"
                                  ? "Aporte"
                                  : mov.type === "resgate"
                                    ? "Resgate"
                                    : "Atualização"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {mov.type !== "atualizacao" ? fmt(mov.value) : "—"}
                            </TableCell>
                            <TableCell className="text-right font-medium">{fmt(mov.balance_after)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </>
            );
          })()}
      </DialogContent>
    </Dialog>
  );
}
