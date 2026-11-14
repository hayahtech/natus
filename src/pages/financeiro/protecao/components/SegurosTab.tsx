import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, ShieldAlert } from "lucide-react";
import { fmt } from "@/lib/format";
import { INSURANCE_TYPE_LABELS, type InsurancePolicy } from "../types";
import { getInsuranceStatus } from "../status";
import { InsuranceCard } from "./InsuranceCard";

interface Props {
  insurance: InsurancePolicy[];
  totalMonthly: number;
  totalCoverage: number;
  missing: InsurancePolicy["type"][];
  onAdd: () => void;
}

export function SegurosTab({ insurance, totalMonthly, totalCoverage, missing, onAdd }: Props) {
  return (
    <>
      <div className="flex items-center justify-end">
        <Button onClick={onAdd} className="gap-2"><Plus className="h-4 w-4" /> Nova apólice</Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-5">
          <p className="text-xs text-muted-foreground mb-1">Apólices ativas</p>
          <p className="text-2xl font-bold text-foreground">{insurance.filter(p => getInsuranceStatus(p).status === "active" || getInsuranceStatus(p).status === "attention").length}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-5">
          <p className="text-xs text-muted-foreground mb-1">Custo mensal total</p>
          <p className="text-2xl font-bold text-foreground">{fmt(totalMonthly)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-5">
          <p className="text-xs text-muted-foreground mb-1">Cobertura total</p>
          <p className="text-2xl font-bold text-foreground">{fmt(totalCoverage)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-5">
          <p className="text-xs text-muted-foreground mb-1">Custo anual</p>
          <p className="text-2xl font-bold text-foreground">{fmt(totalMonthly * 12)}</p>
        </CardContent></Card>
      </div>

      {/* Gap analysis */}
      {missing.length > 0 && (
        <Card className="border-warning/30">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="h-4 w-4 text-warning" />
              <p className="font-medium text-sm text-foreground">Análise de lacunas</p>
            </div>
            {missing.map(t => (
              <p key={t} className="text-xs text-muted-foreground py-0.5">
                ⚠️ Você não possui seguro <span className="font-medium text-foreground">{INSURANCE_TYPE_LABELS[t]}</span>
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {insurance.map(p => <InsuranceCard key={p.id} p={p} />)}
      </div>
    </>
  );
}
