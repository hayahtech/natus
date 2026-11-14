import { useState } from "react";
import { useRegistros } from "@/hooks/useRegistros";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DOC_CATEGORY_ICONS, DOC_CATEGORY_LABELS, type ImportantDocument } from "../types";
import { falhouAoSalvar } from "../status";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DocumentoDialog({ open, onOpenChange }: Props) {
  const { criar } = useRegistros<ImportantDocument>("documento");
  const [dName, setDName] = useState("");
  const [dCategory, setDCategory] = useState("pessoal");
  const [dMember, setDMember] = useState("");
  const [dDate, setDDate] = useState("");
  const [dExpiry, setDExpiry] = useState("");
  const [dNotes, setDNotes] = useState("");

  function salvar() {
    if (!dName.trim() || !dDate) { toast({ title: "Informe nome e data do documento", variant: "destructive" }); return; }
    criar.mutate({
      name: dName.trim(), category: dCategory as ImportantDocument["category"], familyMember: dMember,
      documentDate: dDate, expiryDate: dExpiry || undefined, notes: dNotes,
    }, {
      onSuccess: () => {
        onOpenChange(false); toast({ title: "Documento adicionado" });
        setDName(""); setDDate(""); setDExpiry(""); setDNotes("");
      },
      onError: falhouAoSalvar,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Adicionar Documento</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Nome do documento</Label><Input value={dName} onChange={e => setDName(e.target.value)} className="mt-1" /></div>
          <div>
            <Label>Categoria</Label>
            <Select value={dCategory} onValueChange={setDCategory}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(DOC_CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{DOC_CATEGORY_ICONS[k]} {v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Membro da família</Label><Input value={dMember} onChange={e => setDMember(e.target.value)} className="mt-1" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Data do documento</Label><Input type="date" value={dDate} onChange={e => setDDate(e.target.value)} className="mt-1" /></div>
            <div><Label>Validade (opcional)</Label><Input type="date" value={dExpiry} onChange={e => setDExpiry(e.target.value)} className="mt-1" /></div>
          </div>
          <div><Label>Observações</Label><Textarea value={dNotes} onChange={e => setDNotes(e.target.value)} className="mt-1" rows={2} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={criar.isPending} onClick={salvar}>Adicionar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
