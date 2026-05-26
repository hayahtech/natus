import { differenceInDays, parseISO } from "date-fns";
import { AlertTriangle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { fmt } from "@/lib/format";
import { EVENT_ICONS, type FamilyEvent } from "../types";
import { EventCard } from "./EventCard";

interface Props {
  events: FamilyEvent[];
  onAddEvent: () => void;
}

export function EventosTab({ events, onAddEvent }: Props) {
  const sortedEvents = [...events].sort(
    (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime(),
  );

  const pendingNearby = events.filter((ev) => {
    const d = differenceInDays(parseISO(ev.date), new Date());
    return d > 0 && d <= 90 && ev.spent < ev.budget * 0.5;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Eventos Familiares</h2>
        <Button onClick={onAddEvent} className="gap-2">
          <Plus className="h-4 w-4" /> Novo evento
        </Button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedEvents.map((ev) => (
          <EventCard key={ev.id} event={ev} />
        ))}
      </div>

      {pendingNearby.length > 0 && (
        <Card className="border-warning/30">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <p className="font-medium text-sm text-foreground">
                Eventos próximos com orçamento pendente
              </p>
            </div>
            {pendingNearby.map((ev) => (
              <div key={ev.id} className="flex justify-between text-sm py-1.5">
                <span className="text-foreground">
                  {EVENT_ICONS[ev.type]} {ev.name} — em{" "}
                  {differenceInDays(parseISO(ev.date), new Date())} dias
                </span>
                <span className="text-warning font-medium">{fmt(ev.budget - ev.spent)} faltando</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
