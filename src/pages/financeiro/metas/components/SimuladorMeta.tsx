import { useState } from "react";
import { fmt } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { format, addMonths, parseISO } from "date-fns";
import type { MetaFinanceira } from "@/data/metas-config";

interface Props {
  meta: MetaFinanceira;
  monthlyNeeded: number;
  remaining: number;
}

export function SimuladorMeta({ meta, monthlyNeeded, remaining }: Props) {
  // Nasce no aporte mensal necessário (centavos); o usuário ajusta no controle
  const [simSlider, setSimSlider] = useState([monthlyNeeded || 100000]);
  const simMonthly = simSlider[0] || monthlyNeeded || 100000; // centavos
  const simMonths = simMonthly > 0 ? Math.ceil(remaining / simMonthly) : 0;
  const simDate = addMonths(new Date(), simMonths);

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Simulador</CardTitle><CardDescription>Ajuste o aporte mensal para ver o impacto</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label>Aporte mensal: {fmt(simSlider[0] || monthlyNeeded || 100000)}</Label>
          <Slider min={10000} max={Math.max(remaining, 1000000)} step={10000} value={simSlider[0] ? simSlider : [monthlyNeeded || 100000]} onValueChange={setSimSlider} className="mt-2" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="bg-muted/50"><CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Com {fmt(simMonthly)}/mês</p>
            <p className="text-lg font-bold text-foreground">Atinge em {simMonths} meses</p>
            <p className="text-sm text-muted-foreground">{format(simDate, "dd/MM/yyyy")}</p>
          </CardContent></Card>
          <Card className="bg-muted/50"><CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Para atingir no prazo</p>
            <p className="text-lg font-bold text-foreground">{fmt(monthlyNeeded || 0)}/mês</p>
            <p className="text-sm text-muted-foreground">{meta.target_date ? format(parseISO(meta.target_date), "dd/MM/yyyy") : "Sem data alvo"}</p>
          </CardContent></Card>
        </div>
      </CardContent>
    </Card>
  );
}
