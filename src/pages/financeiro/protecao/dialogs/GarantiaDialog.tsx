import { useState } from "react";
import { useRegistros } from "@/hooks/useRegistros";
import { lerCentavosOuZero } from "@/lib/dinheiro";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { WARRANTY_CATEGORY_ICONS, WARRANTY_CATEGORY_LABELS, type WarrantyProduct } from "../types";
import { falhouAoSalvar } from "../status";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GarantiaDialog({ open, onOpenChange }: Props) {
  const { criar } = useRegistros<WarrantyProduct>("garantia");
  const [wName, setWName] = useState("");
  const [wCategory, setWCategory] = useState("eletronico");
  const [wDate, setWDate] = useState("");
  const [wPrice, setWPrice] = useState("");
  const [wStore, setWStore] = useState("");
  const [wManufacturer, setWManufacturer] = useState("12");
  const [wExtended, setWExtended] = useState("0");
  const [wSerial, setWSerial] = useState("");
  const [wNotes, setWNotes] = useState("");

  function salvar() {
    if (!wName.trim() || !wDate) { toast({ title: "Informe nome e data da compra", variant: "destructive" }); return; }
    criar.mutate({
      name: wName.trim(), category: wCategory as WarrantyProduct["category"], purchaseDate: wDate,
      price: lerCentavosOuZero(wPrice), store: wStore, legalWarrantyDays: 90,
      manufacturerWarrantyMonths: parseInt(wManufacturer) || 0, extendedWarrantyMonths: parseInt(wExtended) || 0,
      serialNumber: wSerial, notes: wNotes,
    }, {
      onSuccess: () => {
        onOpenChange(false); toast({ title: "Garantia cadastrada", description: wName });
        setWName(""); setWDate(""); setWPrice(""); setWStore(""); setWSerial(""); setWNotes("");
      },
      onError: falhouAoSalvar,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Cadastrar Garantia</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Nome do produto</Label><Input value={wName} onChange={e => setWName(e.target.value)} className="mt-1" placeholder="Ex: Notebook Dell XPS 15" /></div>
          <div>
            <Label>Categoria</Label>
            <Select value={wCategory} onValueChange={setWCategory}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(WARRANTY_CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{WARRANTY_CATEGORY_ICONS[k]} {v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Data da compra</Label><Input type="date" value={wDate} onChange={e => setWDate(e.target.value)} className="mt-1" /></div>
            <div><Label>Valor pago (R$)</Label><Input type="text" inputMode="decimal" placeholder="0,00" value={wPrice} onChange={e => setWPrice(e.target.value)} className="mt-1" /></div>
          </div>
          <div><Label>Local de compra</Label><Input value={wStore} onChange={e => setWStore(e.target.value)} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Garantia fabricante (meses)</Label><Input type="number" value={wManufacturer} onChange={e => setWManufacturer(e.target.value)} className="mt-1" /></div>
            <div><Label>Garantia estendida (meses)</Label><Input type="number" value={wExtended} onChange={e => setWExtended(e.target.value)} className="mt-1" /></div>
          </div>
          <div><Label>Nº de série / IMEI</Label><Input value={wSerial} onChange={e => setWSerial(e.target.value)} className="mt-1" /></div>
          <div><Label>Observações</Label><Textarea value={wNotes} onChange={e => setWNotes(e.target.value)} className="mt-1" rows={2} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={criar.isPending} onClick={salvar}>Cadastrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
