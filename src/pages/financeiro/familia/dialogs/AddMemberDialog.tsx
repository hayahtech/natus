import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddMemberDialog({ open, onOpenChange }: Props) {
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("filho");
  const [birth, setBirth] = useState("");
  const [income, setIncome] = useState("");

  const reset = () => {
    setName("");
    setRelation("filho");
    setBirth("");
    setIncome("");
  };

  const submit = () => {
    onOpenChange(false);
    toast({ title: "Membro adicionado", description: `${name} foi adicionado à família.` });
    reset();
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
              type="number"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="mt-1"
              placeholder="0"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit}>Adicionar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
