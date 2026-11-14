import { fmt } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { MetaFinanceira } from "@/data/metas-config";

export function MetaConcluida({ meta }: { meta: MetaFinanceira }) {
  return (
    <Card className="opacity-80">
      <CardContent className="pt-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xl">{meta.emoji}</span>
          <div>
            <p className="font-medium text-foreground">{meta.name}</p>
            <p className="text-xs text-muted-foreground">Concluída em {meta.completed_at ? format(parseISO(meta.completed_at), "dd/MM/yyyy") : ""}</p>
          </div>
          <CheckCircle2 className="h-5 w-5 text-primary ml-auto" />
        </div>
        <Progress value={100} className="h-2" />
        <p className="text-sm font-medium text-foreground mt-1">{fmt(meta.target_amount)}</p>
      </CardContent>
    </Card>
  );
}
