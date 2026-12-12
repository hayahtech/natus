import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmt, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SplitMethod } from "../types";
import type { SplitCalculation } from "../hooks/useSplitCalculation";
import type { Transacao } from "@/types/financeiro";

interface Props {
  splitCalc: SplitCalculation | null;
  splitMethod: SplitMethod;
  onSplitMethodChange: (m: SplitMethod) => void;
  hasEnoughEarners: boolean;
  /** Acerto já gravado neste mês, se houver (some o botão, para não registrar duas vezes). */
  acertoRegistrado?: Transacao;
  onRegistrarAcerto: () => void;
}

export function DivisaoTab({ splitCalc, splitMethod, onSplitMethodChange, hasEnoughEarners, acertoRegistrado, onRegistrarAcerto }: Props) {
  if (!hasEnoughEarners) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          Necessário pelo menos 2 membros com renda para a divisão de despesas.
        </CardContent>
      </Card>
    );
  }
  if (!splitCalc) return null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Método de Divisão</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={splitMethod} onValueChange={(v) => onSplitMethodChange(v as SplitMethod)}>
            <SelectTrigger aria-label="Método de divisão" className="w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="50/50">50/50 — Metade cada</SelectItem>
              <SelectItem value="proporcional">Proporcional à renda</SelectItem>
              <SelectItem value="personalizado">Personalizado por categoria</SelectItem>
            </SelectContent>
          </Select>
          {splitMethod === "proporcional" && (
            <p className="text-xs text-muted-foreground mt-2">
              {splitCalc.m1.name}: {splitCalc.m1Pct}% • {splitCalc.m2.name}: {splitCalc.m2Pct}%
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Despesas do Mês por Categoria</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">{splitCalc.m1.name} pagou</TableHead>
                <TableHead className="text-right">{splitCalc.m2.name} pagou</TableHead>
                <TableHead className="text-right">Deveria ({splitCalc.m1.name})</TableHead>
                <TableHead className="text-right">Diferença</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {splitCalc.rows.map((r) => (
                <TableRow key={r.category}>
                  <TableCell className="font-medium">{r.category}</TableCell>
                  <TableCell className="text-right">{fmt(r.total)}</TableCell>
                  <TableCell className="text-right">{fmt(r.paid1)}</TableCell>
                  <TableCell className="text-right">{fmt(r.paid2)}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{fmt(r.should1)}</TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-medium",
                      r.diff1 > 0 ? "text-primary" : r.diff1 < 0 ? "text-destructive" : "text-foreground",
                    )}
                  >
                    {r.diff1 > 0 ? `+${fmt(r.diff1)}` : fmt(r.diff1)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className={cn(splitCalc.totalDiff1 > 0 ? "border-primary/30" : "border-warning/30")}>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Acerto do mês</p>
              {splitCalc.totalDiff1 > 0 ? (
                <p className="text-lg font-bold text-foreground">
                  {splitCalc.m2.name} deve {fmt(splitCalc.totalDiff1)} para {splitCalc.m1.name}
                </p>
              ) : splitCalc.totalDiff1 < 0 ? (
                <p className="text-lg font-bold text-foreground">
                  {splitCalc.m1.name} deve {fmt(Math.abs(splitCalc.totalDiff1))} para {splitCalc.m2.name}
                </p>
              ) : (
                <p className="text-lg font-bold text-primary">Tudo certo! Sem acerto necessário.</p>
              )}
            </div>
            {splitCalc.totalDiff1 !== 0 && (
              acertoRegistrado ? (
                <p className="text-sm text-muted-foreground text-right">
                  Acerto registrado em {formatDate(acertoRegistrado.data)}
                  <br />
                  ({fmt(acertoRegistrado.valor)}, em Movimentações)
                </p>
              ) : (
                <Button onClick={onRegistrarAcerto}>Registrar acerto</Button>
              )
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
