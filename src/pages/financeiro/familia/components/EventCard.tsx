import { differenceInDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EVENT_ICONS, type FamilyEvent } from "../types";

export function EventCard({ event }: { event: FamilyEvent }) {
  const pctUsed = event.budget > 0 ? Math.round((event.spent / event.budget) * 100) : 0;
  const daysUntil = differenceInDays(parseISO(event.date), new Date());
  const isClose = daysUntil <= 60 && daysUntil > 0;
  const remaining = event.budget - event.spent;

  return (
    <Card className={cn(isClose && remaining > 0 && "border-warning/40")}>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">{EVENT_ICONS[event.type]}</span>
            <div>
              <p className="font-semibold text-foreground">{event.name}</p>
              <p className="text-xs text-muted-foreground">
                {format(parseISO(event.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </p>
            </div>
          </div>
          {daysUntil > 0 ? (
            <Badge variant={isClose ? "destructive" : "secondary"} className="text-xs">
              {daysUntil} dias
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-xs">
              Passado
            </Badge>
          )}
        </div>

        <div className="flex justify-between text-sm mb-2">
          <span className="text-muted-foreground">Orçamento: {fmt(event.budget)}</span>
          <span className={cn("font-medium", pctUsed > 90 ? "text-destructive" : "text-foreground")}>
            {pctUsed}% usado
          </span>
        </div>
        <Progress value={Math.min(pctUsed, 100)} className="h-2 mb-3" />

        <div className="space-y-1.5">
          {event.items.map((item, i) => (
            <div key={i} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                {item.paid ? (
                  <CheckCircle2 className="h-3 w-3 text-primary" />
                ) : (
                  <div className="h-3 w-3 rounded-full border border-muted-foreground/30" />
                )}
                <span className={cn(item.paid ? "text-muted-foreground line-through" : "text-foreground")}>
                  {item.name}
                </span>
              </div>
              <span className="font-medium text-foreground">{fmt(item.value)}</span>
            </div>
          ))}
        </div>

        {isClose && remaining > event.budget * 0.5 && (
          <div className="mt-3 p-2 rounded bg-warning/10 border border-warning/20 flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-warning" />
            <p className="text-xs text-warning-foreground">
              Evento próximo com {fmt(remaining)} ainda não cobertos
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
