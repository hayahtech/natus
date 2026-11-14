import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from "lucide-react";

interface Alerta { type: string; name: string; daysLeft: number; icon: string }

export function AlertasVencimento({ alertas }: { alertas: Alerta[] }) {
  if (alertas.length === 0) return null;
  return (
    <Card className="border-warning/40">
      <CardContent className="pt-4 pb-3">
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle className="h-4 w-4 text-warning" />
          <p className="font-medium text-sm text-foreground">Alertas de vencimento ({alertas.length})</p>
        </div>
        <div className="space-y-1">
          {alertas.slice(0, 5).map((a, i) => (
            <div key={i} className="flex items-center justify-between text-xs py-1">
              <span className="text-foreground">{a.icon} {a.type}: {a.name}</span>
              <Badge variant={a.daysLeft <= 30 ? "destructive" : "secondary"} className="text-xs">{a.daysLeft}d</Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
