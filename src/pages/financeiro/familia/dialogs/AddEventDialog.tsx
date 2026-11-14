import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { lerCentavosOuZero } from "@/lib/dinheiro";
import type { FamilyEvent } from "../types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (event: Omit<FamilyEvent, "id">) => Promise<void>;
}

export function AddEventDialog({ open, onOpenChange, onSave }: Props) {
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<string>("aniversario");
  const [date, setDate] = useState("");
  const [budget, setBudget] = useState("");

  const submit = async () => {
    const orcamento = lerCentavosOuZero(budget);
    if (!name.trim() || !date || orcamento <= 0) {
      toast({ title: "Preencha nome, data e orçamento", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await onSave({ name: name.trim(), type: type as FamilyEvent["type"], date, budget: orcamento, spent: 0, items: [] });
      onOpenChange(false);
      toast({ title: "Evento criado", description: `${name} adicionado ao planejamento.` });
      setName("");
      setBudget("");
    } catch (e) {
      toast({ title: "Não foi possível salvar", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo Evento Familiar</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Nome do evento</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Tipo</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="aniversario">🎂 Aniversário</SelectItem>
                <SelectItem value="natal">🎄 Natal/Festas</SelectItem>
                <SelectItem value="viagem">✈️ Viagem</SelectItem>
                <SelectItem value="volta_aulas">📚 Volta às aulas</SelectItem>
                <SelectItem value="formatura">🎓 Formatura</SelectItem>
                <SelectItem value="outro">📅 Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Data</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Orçamento total (R$)</Label>
            <Input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving}>Criar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
