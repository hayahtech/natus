import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/format";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { format, parseISO } from "date-fns";
import { WARRANTY_CATEGORY_ICONS, WARRANTY_CATEGORY_LABELS, type WarrantyProduct } from "../types";
import { getWarrantyEnd, getWarrantyStatus } from "../status";

export function WarrantyCard({ w }: { w: WarrantyProduct }) {
  const st = getWarrantyStatus(w);
  const end = getWarrantyEnd(w);
  return (
    <Card className={cn("hover:shadow-md transition-shadow", st.status === "expiring" && "border-warning/40", st.status === "expired" && "border-destructive/30")}>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-lg">{WARRANTY_CATEGORY_ICONS[w.category]}</span>
            <div>
              <p className="font-semibold text-foreground text-sm">{w.name}</p>
              <p className="text-xs text-muted-foreground">{WARRANTY_CATEGORY_LABELS[w.category]} • {w.store}</p>
            </div>
          </div>
          <Badge variant={st.status === "active" ? "default" : st.status === "expiring" ? "secondary" : "destructive"} className="text-xs shrink-0">
            {st.status === "active" && <CheckCircle2 className="h-3 w-3 mr-1" />}
            {st.status === "expiring" && <AlertTriangle className="h-3 w-3 mr-1" />}
            {st.status === "expired" && <XCircle className="h-3 w-3 mr-1" />}
            {st.label}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mt-3">
          <div><span className="text-muted-foreground">Compra:</span> <span className="text-foreground">{format(parseISO(w.purchaseDate), "dd/MM/yyyy")}</span></div>
          <div><span className="text-muted-foreground">Valor:</span> <span className="text-foreground">{fmt(w.price)}</span></div>
          <div><span className="text-muted-foreground">Garantia até:</span> <span className={st.color}>{format(end, "dd/MM/yyyy")}</span></div>
          {w.serialNumber && <div><span className="text-muted-foreground">S/N:</span> <span className="text-foreground font-mono text-xs">{w.serialNumber}</span></div>}
        </div>
        <div className="flex gap-2 mt-3 text-xs">
          <Badge variant="outline" className="text-xs">Legal: {w.legalWarrantyDays}d</Badge>
          <Badge variant="outline" className="text-xs">Fabricante: {w.manufacturerWarrantyMonths}m</Badge>
          {w.extendedWarrantyMonths > 0 && <Badge variant="outline" className="text-xs border-primary/30 text-primary">Estendida: +{w.extendedWarrantyMonths}m</Badge>}
        </div>
        {w.notes && <p className="text-xs text-muted-foreground mt-2 italic">{w.notes}</p>}
      </CardContent>
    </Card>
  );
}
