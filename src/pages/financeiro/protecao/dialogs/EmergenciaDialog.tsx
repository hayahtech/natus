import { fmt } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Phone, Siren } from "lucide-react";
import type { ImportantDocument, InsurancePolicy } from "../types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  insurance: InsurancePolicy[];
  documents: ImportantDocument[];
}

export function EmergenciaDialog({ open, onOpenChange, insurance, documents }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <Siren className="h-5 w-5" /> Modo Emergência
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Health insurance */}
          {insurance.filter(p => p.type === "saude").map(p => (
            <div key={p.id} className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">🏥</span>
                <p className="font-semibold text-foreground text-sm">Plano de Saúde</p>
              </div>
              <p className="text-xs text-foreground">{p.insurer} — Apólice: <span className="font-mono">{p.policyNumber}</span></p>
              <div className="flex items-center gap-1 mt-1">
                <Phone className="h-3 w-3 text-primary" />
                <span className="text-sm font-bold text-primary">{p.claimsPhone}</span>
              </div>
            </div>
          ))}

          {/* Life insurance */}
          {insurance.filter(p => p.type === "vida").map(p => (
            <div key={p.id} className="p-3 rounded-lg bg-destructive/5 border border-destructive/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">❤️</span>
                <p className="font-semibold text-foreground text-sm">Seguro de Vida</p>
              </div>
              <p className="text-xs text-foreground">{p.insurer} — Apólice: <span className="font-mono">{p.policyNumber}</span></p>
              <p className="text-xs text-foreground">Beneficiário: <span className="font-medium">{p.beneficiary}</span></p>
              <p className="text-xs text-foreground">Cobertura: <span className="font-medium">{fmt(p.coverageAmount)}</span></p>
              <div className="flex items-center gap-1 mt-1">
                <Phone className="h-3 w-3 text-destructive" />
                <span className="text-sm font-bold text-destructive">{p.claimsPhone}</span>
              </div>
            </div>
          ))}

          {/* Vehicle insurance */}
          {insurance.filter(p => p.type === "veiculo").map(p => (
            <div key={p.id} className="p-3 rounded-lg bg-info/5 border border-info/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">🚗</span>
                <p className="font-semibold text-foreground text-sm">Seguro Veicular</p>
              </div>
              <p className="text-xs text-foreground">{p.insurer} — Apólice: <span className="font-mono">{p.policyNumber}</span></p>
              <div className="flex items-center gap-1 mt-1">
                <Phone className="h-3 w-3 text-info" />
                <span className="text-sm font-bold text-info-foreground">{p.claimsPhone}</span>
              </div>
            </div>
          ))}

          {/* Key documents */}
          <div className="p-3 rounded-lg bg-muted/50 border border-border">
            <p className="font-semibold text-foreground text-sm mb-2">📄 Documentos Importantes</p>
            {documents.filter(d => ["pessoal", "saude"].includes(d.category)).slice(0, 5).map(d => (
              <div key={d.id} className="flex items-center justify-between text-xs py-1">
                <span className="text-foreground">{d.name} ({d.familyMember})</span>
                <Button variant="ghost" size="sm" className="h-6 text-xs">Abrir</Button>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
