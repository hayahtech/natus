import { fmt } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";
import { ArrowLeft, Share2 } from "lucide-react";
import type { MetaFinanceira } from "@/data/metas-config";
import { getMonthlyNeeded, rotuloPrioridade } from "../utils";
import { GraficoEvolucaoMeta } from "./GraficoEvolucaoMeta";
import { SimuladorMeta } from "./SimuladorMeta";
import { HistoricoAportes } from "./HistoricoAportes";

interface Props {
  meta: MetaFinanceira;
  onVoltar: () => void;
  onAporte: (metaId: string) => void;
}

export function DetalheMeta({ meta, onVoltar, onAporte }: Props) {
  const pct = Math.round((meta.current_amount / meta.target_amount) * 100);
  const monthlyNeeded = getMonthlyNeeded(meta);
  const remaining = meta.target_amount - meta.current_amount;

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={onVoltar} className="gap-2">
        <ArrowLeft className="h-4 w-4" /> Voltar às Metas
      </Button>

      <div className="flex flex-wrap items-center gap-4">
        <span className="text-4xl">{meta.emoji}</span>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-foreground">{meta.name}</h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <Badge variant={meta.completed_at ? "default" : "secondary"}>{meta.completed_at ? "Concluída ✅" : "Em andamento"}</Badge>
            <Badge variant="outline" style={{ borderColor: `hsl(${meta.color})`, color: `hsl(${meta.color})` }}>{meta.category}</Badge>
            <Badge variant={meta.priority === "alta" ? "destructive" : "outline"}>
              {rotuloPrioridade(meta.priority)}
            </Badge>
          </div>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={() => toast({ title: "Imagem da meta copiada! 📋", description: `${meta.emoji} ${meta.name} — ${pct}% concluída 🎯` })}>
          <Share2 className="h-4 w-4" /> Compartilhar
        </Button>
      </div>

      {/* Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-muted-foreground">Progresso</span>
            <span className="font-semibold">{pct}%</span>
          </div>
          <Progress value={pct} className="h-3" />
          <div className="flex justify-between text-sm mt-2">
            <span className="font-medium text-foreground">{fmt(meta.current_amount)}</span>
            <span className="text-muted-foreground">{fmt(meta.target_amount)}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t">
            <div><p className="text-xs text-muted-foreground">Faltam</p><p className="font-semibold text-foreground">{fmt(remaining)}</p></div>
            <div><p className="text-xs text-muted-foreground">Prazo</p><p className="font-semibold text-foreground">{meta.target_date ? format(parseISO(meta.target_date), "dd/MM/yyyy") : "Sem prazo"}</p></div>
            <div><p className="text-xs text-muted-foreground">Aporte mensal necessário</p><p className="font-semibold text-foreground">{fmt(monthlyNeeded || 0)}/mês</p></div>
          </div>
        </CardContent>
      </Card>

      <GraficoEvolucaoMeta meta={meta} />
      <SimuladorMeta meta={meta} monthlyNeeded={monthlyNeeded} remaining={remaining} />
      <HistoricoAportes meta={meta} onAporte={onAporte} />
    </div>
  );
}
