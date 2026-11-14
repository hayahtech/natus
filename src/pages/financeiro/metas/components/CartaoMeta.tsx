import { fmt } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Wallet } from "lucide-react";
import type { MetaFinanceira } from "@/data/metas-config";
import { getMonthlyNeeded, getMonthsRemaining, rotuloPrioridade } from "../utils";

interface Props {
  meta: MetaFinanceira;
  onAporte: (metaId: string) => void;
  onDetalhes: (meta: MetaFinanceira) => void;
}

export function CartaoMeta({ meta, onAporte, onDetalhes }: Props) {
  const pct = Math.round((meta.current_amount / meta.target_amount) * 100);
  const remaining = meta.target_amount - meta.current_amount;
  const months = getMonthsRemaining(meta);
  const monthly = getMonthlyNeeded(meta);
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <div className="h-1.5" style={{ background: `hsl(${meta.color})` }} />
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{meta.emoji}</span>
            <div>
              <p className="font-semibold text-foreground">{meta.name}</p>
              <p className="text-xs text-muted-foreground">{meta.category}</p>
            </div>
          </div>
          <Badge variant={meta.priority === "alta" ? "destructive" : "outline"} className="text-xs">
            {rotuloPrioridade(meta.priority)}
          </Badge>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-muted-foreground">{fmt(meta.current_amount)}</span>
            <span className="font-medium" style={{ color: `hsl(${meta.color})` }}>{pct}%</span>
          </div>
          <div className="relative h-2.5 rounded-full bg-secondary overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: `hsl(${meta.color})` }} />
          </div>
          <p className="text-xs text-muted-foreground mt-1 text-right">{fmt(meta.target_amount)}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div><span className="text-muted-foreground">Faltam:</span> <span className="font-medium text-foreground">{fmt(remaining)}</span></div>
          <div><span className="text-muted-foreground">Prazo:</span> <span className="font-medium text-foreground">{months !== null ? `${months} meses` : "Sem prazo"}</span></div>
          <div className="col-span-2"><span className="text-muted-foreground">Necessário:</span> <span className="font-medium text-foreground">{fmt(monthly || 0)}/mês</span></div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button size="sm" className="flex-1" onClick={() => onAporte(meta.id)}>
            <Wallet className="h-3 w-3 mr-1" /> Guardar agora
          </Button>
          <Button size="sm" variant="outline" className="flex-1" onClick={() => onDetalhes(meta)}>
            Ver detalhes
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
