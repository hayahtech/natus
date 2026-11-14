import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/format";
import { arredondar } from "@/lib/dinheiro";
import { Phone } from "lucide-react";
import { format, parseISO } from "date-fns";
import { FREQ_TO_MONTHLY, INSURANCE_TYPE_ICONS, INSURANCE_TYPE_LABELS, type InsurancePolicy } from "../types";
import { getInsuranceStatus } from "../status";

export function InsuranceCard({ p }: { p: InsurancePolicy }) {
  const st = getInsuranceStatus(p);
  const monthlyPremium = arredondar(p.premiumAmount / (FREQ_TO_MONTHLY[p.premiumFrequency] || 1));
  return (
    <Card className={cn("hover:shadow-md transition-shadow", st.status === "expiring" && "border-destructive/40", st.status === "attention" && "border-warning/40")}>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-lg">{INSURANCE_TYPE_ICONS[p.type]}</span>
            <div>
              <p className="font-semibold text-foreground text-sm">Seguro {INSURANCE_TYPE_LABELS[p.type]}</p>
              <p className="text-xs text-muted-foreground">{p.insurer} • {p.policyNumber}</p>
            </div>
          </div>
          <Badge variant={st.status === "active" ? "default" : st.status === "expired" ? "destructive" : "secondary"} className="text-xs shrink-0">
            {st.label}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs mt-3">
          <div><span className="text-muted-foreground">Beneficiário:</span> <span className="text-foreground">{p.beneficiary}</span></div>
          {p.coverageAmount > 0 && <div><span className="text-muted-foreground">Cobertura:</span> <span className="text-foreground font-medium">{fmt(p.coverageAmount)}</span></div>}
          <div><span className="text-muted-foreground">Prêmio:</span> <span className="text-foreground">{fmt(p.premiumAmount)}/{p.premiumFrequency === "mensal" ? "mês" : p.premiumFrequency}</span></div>
          <div><span className="text-muted-foreground">Vigência:</span> <span className="text-foreground">{format(parseISO(p.startDate), "dd/MM/yy")} — {format(parseISO(p.endDate), "dd/MM/yy")}</span></div>
        </div>
        {p.coverages.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {p.coverages.slice(0, 4).map(c => <Badge key={c} variant="outline" className="text-xs">{c}</Badge>)}
            {p.coverages.length > 4 && <Badge variant="outline" className="text-xs">+{p.coverages.length - 4}</Badge>}
          </div>
        )}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50">
          <span className="text-xs text-muted-foreground">≈ {fmt(monthlyPremium)}/mês</span>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Phone className="h-3 w-3" />
            <span>{p.claimsPhone}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
