import { useState } from "react";
import { useRegistros } from "@/hooks/useRegistros";
import { lerCentavosOuZero } from "@/lib/dinheiro";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { INSURANCE_TYPE_ICONS, INSURANCE_TYPE_LABELS, type InsurancePolicy } from "../types";
import { falhouAoSalvar } from "../status";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SeguroDialog({ open, onOpenChange }: Props) {
  const { criar } = useRegistros<InsurancePolicy>("seguro");
  const [iType, setIType] = useState("vida");
  const [iInsurer, setIInsurer] = useState("");
  const [iPolicy, setIPolicy] = useState("");
  const [iBeneficiary, setIBeneficiary] = useState("");
  const [iCoverage, setICoverage] = useState("");
  const [iPremium, setIPremium] = useState("");
  const [iFrequency, setIFrequency] = useState("mensal");
  const [iStart, setIStart] = useState("");
  const [iEnd, setIEnd] = useState("");
  const [iPhone, setIPhone] = useState("");

  function salvar() {
    if (!iInsurer.trim() || !iStart || !iEnd) { toast({ title: "Informe seguradora e vigência", variant: "destructive" }); return; }
    criar.mutate({
      type: iType as InsurancePolicy["type"], insurer: iInsurer.trim(), policyNumber: iPolicy, beneficiary: iBeneficiary,
      coverageAmount: lerCentavosOuZero(iCoverage), premiumAmount: lerCentavosOuZero(iPremium),
      premiumFrequency: iFrequency as InsurancePolicy["premiumFrequency"], startDate: iStart, endDate: iEnd,
      claimsPhone: iPhone, coverages: [], exclusions: "",
    }, {
      onSuccess: () => {
        onOpenChange(false); toast({ title: "Apólice cadastrada" });
        setIInsurer(""); setIPolicy(""); setIBeneficiary(""); setICoverage(""); setIPremium(""); setIPhone("");
      },
      onError: falhouAoSalvar,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Cadastrar Apólice de Seguro</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Tipo de seguro</Label>
            <Select value={iType} onValueChange={setIType}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(INSURANCE_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{INSURANCE_TYPE_ICONS[k]} {v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Seguradora</Label><Input value={iInsurer} onChange={e => setIInsurer(e.target.value)} className="mt-1" /></div>
            <div><Label>Nº da apólice</Label><Input value={iPolicy} onChange={e => setIPolicy(e.target.value)} className="mt-1" /></div>
          </div>
          <div><Label>Beneficiário principal</Label><Input value={iBeneficiary} onChange={e => setIBeneficiary(e.target.value)} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Valor segurado (R$)</Label><Input type="text" inputMode="decimal" placeholder="0,00" value={iCoverage} onChange={e => setICoverage(e.target.value)} className="mt-1" /></div>
            <div><Label>Prêmio (R$)</Label><Input type="text" inputMode="decimal" placeholder="0,00" value={iPremium} onChange={e => setIPremium(e.target.value)} className="mt-1" /></div>
          </div>
          <div>
            <Label>Periodicidade</Label>
            <Select value={iFrequency} onValueChange={setIFrequency}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="mensal">Mensal</SelectItem>
                <SelectItem value="trimestral">Trimestral</SelectItem>
                <SelectItem value="semestral">Semestral</SelectItem>
                <SelectItem value="anual">Anual</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Início vigência</Label><Input type="date" value={iStart} onChange={e => setIStart(e.target.value)} className="mt-1" /></div>
            <div><Label>Fim vigência</Label><Input type="date" value={iEnd} onChange={e => setIEnd(e.target.value)} className="mt-1" /></div>
          </div>
          <div><Label>Telefone sinistros</Label><Input value={iPhone} onChange={e => setIPhone(e.target.value)} className="mt-1" placeholder="0800-..." /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={criar.isPending} onClick={salvar}>Cadastrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
