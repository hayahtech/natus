import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { lerCentavosOuZero } from "@/lib/dinheiro";
import type { FamilyMember } from "../types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (member: Omit<FamilyMember, "id">, allowance: number) => Promise<void>;
}

export function AddMemberDialog({ open, onOpenChange, onSave }: Props) {
  const [allowance, setAllowance] = useState("");
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("filho");
  const [birth, setBirth] = useState("");
  const [income, setIncome] = useState("");

  const reset = () => {
    setName("");
    setRelation("filho");
    setBirth("");
    setIncome("");
    setAllowance("");
  };

  const submit = async () => {
    if (!name.trim()) {
      toast({ title: "Informe o nome", variant: "destructive" });
      return;
    }
    const mesada = relation === "filho" ? lerCentavosOuZero(allowance) : 0;
    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          relation: relation as FamilyMember["relation"],
          birthDate: birth,
          monthlyIncome: lerCentavosOuZero(income),
          receivesAllowance: mesada > 0,
          monthlySpent: 0,
          activeGoals: 0,
        },
        mesada,
      );
      onOpenChange(false);
      toast({ title: "Membro adicionado", description: `${name} foi adicionado à família.` });
      reset();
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
          <DialogTitle>Adicionar Membro</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Nome</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Relação</Label>
            <Select value={relation} onValueChange={setRelation}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="conjuge">Cônjuge/Companheiro(a)</SelectItem>
                <SelectItem value="filho">Filho(a)</SelectItem>
                <SelectItem value="pai_mae">Pai/Mãe</SelectItem>
                <SelectItem value="outro">Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Data de nascimento</Label>
            <Input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Renda mensal (opcional)</Label>
            <Input
              type="text"
              inputMode="decimal"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="mt-1"
              placeholder="0,00"
            />
          </div>
          {relation === "filho" && (
            <div>
              <Label>Mesada mensal (opcional)</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={allowance}
                onChange={(e) => setAllowance(e.target.value)}
                className="mt-1"
                placeholder="0,00"
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving}>Adicionar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
