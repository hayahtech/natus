import { useState } from "react";
import { fmt } from "@/lib/format";
import { lerCentavosOuZero } from "@/lib/dinheiro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import type { MetaFinanceira } from "@/data/metas-config";
import { useAddAporte, useUpdateMeta } from "@/hooks/useMetas";
import { useContas } from "@/hooks/useContas";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Meta que receberá o aporte (undefined = nada a fazer ao confirmar). */
  meta: MetaFinanceira | undefined;
}

export function AporteDialog({ open, onOpenChange, meta }: Props) {
  const addAporte = useAddAporte();
  const updateMeta = useUpdateMeta();
  const { data: contas = [] } = useContas();
  const contasAtivas = contas.filter(c => c.ativa && c.tipo !== "cartao");

  const [aporteDate, setAporteDate] = useState<Date>(new Date());
  const [aporteAmount, setAporteAmount] = useState("");
  const [aporteInstrument, setAporteInstrument] = useState("");
  const [aporteObs, setAporteObs] = useState("");

  const handleAporte = async () => {
    const amount = lerCentavosOuZero(aporteAmount);
    if (!meta || amount <= 0) return;
    try {
      await addAporte.mutateAsync({ metaId: meta.id, aporte: { data: format(aporteDate, "yyyy-MM-dd"), valor: amount, instrumento: aporteInstrument, observacao: aporteObs || undefined } });
      if (meta.current_amount + amount >= meta.target_amount) {
        await updateMeta.mutateAsync({ id: meta.id, dados: { status: "concluida" } });
      }
      onOpenChange(false); setAporteAmount(""); setAporteObs("");
      toast({ title: `Aporte de ${fmt(amount)} registrado! ✅` });
    } catch (e) {
      toast({ title: "Não foi possível registrar o aporte", description: (e as Error).message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Registrar Aporte</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div><Label>Data</Label>
            <Popover><PopoverTrigger asChild>
              <Button variant="outline" className="w-full mt-1 justify-start"><CalendarIcon className="h-4 w-4 mr-2" />{format(aporteDate, "dd/MM/yyyy")}</Button>
            </PopoverTrigger>
              <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={aporteDate} onSelect={d => d && setAporteDate(d)} initialFocus className="p-3 pointer-events-auto" /></PopoverContent>
            </Popover>
          </div>
          <div><Label>Valor (R$)</Label><Input type="text" inputMode="decimal" value={aporteAmount} onChange={e => setAporteAmount(e.target.value)} placeholder="0,00" className="mt-1" /></div>
          <div><Label>Conta de origem</Label>
            <Select value={aporteInstrument} onValueChange={setAporteInstrument}><SelectTrigger className="mt-1"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>{contasAtivas.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent></Select>
          </div>
          <div><Label>Observação</Label><Input value={aporteObs} onChange={e => setAporteObs(e.target.value)} className="mt-1" /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={handleAporte} disabled={addAporte.isPending}>Confirmar Aporte</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
