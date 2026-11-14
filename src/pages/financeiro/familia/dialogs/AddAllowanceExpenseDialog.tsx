import { format } from "date-fns";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { lerCentavosOuZero } from "@/lib/dinheiro";
import { CHILD_CATEGORIES, type AllowanceExpense, type FamilyMember } from "../types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: FamilyMember[];
  defaultChildId?: string;
  onSave: (expense: Omit<AllowanceExpense, "id">) => Promise<void>;
}

export function AddAllowanceExpenseDialog({ open, onOpenChange, children, defaultChildId, onSave }: Props) {
  const [saving, setSaving] = useState(false);
  const [childId, setChildId] = useState(defaultChildId ?? "");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState<string>("Lanche");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const submit = async () => {
    const memberId = childId || defaultChildId || "";
    const valor = lerCentavosOuZero(amount);
    if (!memberId || !desc.trim() || valor <= 0) {
      toast({ title: "Escolha o filho e preencha descrição e valor", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await onSave({ memberId, date, description: desc.trim(), category, amount: valor });
      onOpenChange(false);
      toast({ title: "Gasto registrado" });
      setDesc("");
      setAmount("");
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
          <DialogTitle>Registrar Gasto da Mesada</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Filho</Label>
            <Select value={childId || defaultChildId || ""} onValueChange={setChildId}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {children.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Data</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Descrição</Label>
            <Input value={desc} onChange={(e) => setDesc(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Categoria</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHILD_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Valor (R$)</Label>
            <Input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving}>Registrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
