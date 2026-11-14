import { fmt } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from "date-fns";
import { Plus } from "lucide-react";
import type { MetaFinanceira } from "@/data/metas-config";

interface Props {
  meta: MetaFinanceira;
  onAporte: (metaId: string) => void;
}

export function HistoricoAportes({ meta, onAporte }: Props) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">Histórico de Aportes</CardTitle>
        <Button size="sm" onClick={() => onAporte(meta.id)}>
          <Plus className="h-4 w-4 mr-1" /> Registrar aporte
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Saldo após</TableHead>
              <TableHead>Observação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[...meta.aportes].reverse().map((ap, idx) => {
              const saldoAfter = meta.aportes.slice(0, meta.aportes.length - idx).reduce((s, a) => s + a.amount, 0);
              return (
                <TableRow key={ap.id}>
                  <TableCell>{format(parseISO(ap.date), "dd/MM/yyyy")}</TableCell>
                  <TableCell className="font-medium text-primary">{fmt(ap.amount)}</TableCell>
                  <TableCell>{fmt(saldoAfter)}</TableCell>
                  <TableCell className="text-muted-foreground">{ap.observation || "—"}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
