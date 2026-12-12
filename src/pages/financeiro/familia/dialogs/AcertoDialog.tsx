import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { fmt } from "@/lib/format";
import type { Conta } from "@/types/financeiro";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Quem paga, quem recebe e quanto (centavos). */
  devedor: string;
  credor: string;
  valor: number;
  contas: Conta[];
  onConfirm: (nomeDaConta: string) => Promise<void>;
}

export function AcertoDialog({ open, onOpenChange, devedor, credor, valor, contas, onConfirm }: Props) {
  const [conta, setConta] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!conta) {
      toast({ title: "Escolha de qual conta saiu o dinheiro", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await onConfirm(conta);
      onOpenChange(false);
      toast({ title: "Acerto registrado", description: "Entrou em Movimentações como transferência." });
    } catch (e) {
      toast({ title: "Não foi possível registrar", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar acerto</DialogTitle>
          <DialogDescription>
            {devedor} paga {fmt(valor)} para {credor}. O acerto é gravado como uma transferência em Movimentações;
            o saldo das contas não muda sozinho.
          </DialogDescription>
        </DialogHeader>
        <div>
          <Label>Conta de onde saiu</Label>
          <Select value={conta} onValueChange={setConta}>
            <SelectTrigger aria-label="Conta de onde saiu" className="mt-1">
              <SelectValue placeholder={contas.length ? "Escolha a conta" : "Cadastre uma conta primeiro"} />
            </SelectTrigger>
            <SelectContent>
              {contas.map((c) => (
                <SelectItem key={c.id} value={c.nome}>
                  {c.banco} · {c.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving || contas.length === 0}>
            Registrar acerto
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
