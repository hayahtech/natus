import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { lerCentavosOuZero } from "@/lib/dinheiro";
import type { Conta } from "@/types/financeiro";
import type { AllowanceConfig } from "../types";

const SEM_CONTA = "nenhuma";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Filho cuja mesada está sendo configurada. */
  memberId: string;
  memberName: string;
  contas: Conta[];
  onSave: (config: AllowanceConfig) => Promise<void>;
}

export function ConfigureAllowanceDialog({ open, onOpenChange, memberId, memberName, contas, onSave }: Props) {
  const [saving, setSaving] = useState(false);
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("5");
  const [guardar, setGuardar] = useState("0");
  const [conta, setConta] = useState(SEM_CONTA);

  const submit = async () => {
    const amount = lerCentavosOuZero(valor);
    const payDay = Number(dia);
    const savingsPercent = Number(guardar);
    if (amount <= 0) {
      toast({ title: "Informe o valor da mesada", variant: "destructive" });
      return;
    }
    if (!Number.isInteger(payDay) || payDay < 1 || payDay > 28) {
      toast({ title: "O dia do pagamento vai de 1 a 28", variant: "destructive" });
      return;
    }
    if (!Number.isFinite(savingsPercent) || savingsPercent < 0 || savingsPercent > 100) {
      toast({ title: "A parte guardada vai de 0% a 100%", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await onSave({ memberId, amount, payDay, savingsPercent, sourceAccountId: conta === SEM_CONTA ? "" : conta });
      onOpenChange(false);
      toast({ title: "Mesada configurada" });
      setValor("");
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
          <DialogTitle>Configurar mesada de {memberName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Valor mensal (R$)</Label>
            <Input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="mt-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Dia do pagamento</Label>
              <Input type="number" min={1} max={28} value={dia} onChange={(e) => setDia(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Parte guardada (%)</Label>
              <Input type="number" min={0} max={100} value={guardar} onChange={(e) => setGuardar(e.target.value)} className="mt-1" />
            </div>
          </div>
          <div>
            <Label>Conta de onde sai (opcional)</Label>
            <Select value={conta} onValueChange={setConta}>
              <SelectTrigger aria-label="Conta de onde sai a mesada" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SEM_CONTA}>Não informar</SelectItem>
                {contas.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.banco} · {c.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
