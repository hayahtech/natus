import { useState } from "react";
import { Loader2 } from "lucide-react";
import { CampoPessoa } from "@/components/Pessoa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useCreateConta, useUpdateConta } from "@/hooks/useContas";
import type { Conta, TipoConta } from "@/types/financeiro";
import { lerCentavosOuZero, centavosParaCampo } from "@/lib/dinheiro";
import { BANCOS_LISTA, COR_LETRA, FORM_VAZIO, tipoLabel, type FormConta } from "../utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Conta em edição; null = nova conta. */
  editando: Conta | null;
}

export function ContaDialog({ open, onOpenChange, editando }: Props) {
  const createMutation = useCreateConta();
  const updateMutation = useUpdateConta();
  const [form, setForm] = useState<FormConta>(FORM_VAZIO);
  const [saldoTxt, setSaldoTxt] = useState("");

  // Ao abrir, o formulário nasce vazio (nova) ou com os dados da conta em edição
  const [abertoAntes, setAbertoAntes] = useState(false);
  if (open !== abertoAntes) {
    setAbertoAntes(open);
    if (open) {
      if (editando) {
        setForm({ banco: editando.banco, nome: editando.nome, tipo: editando.tipo, saldo: editando.saldo, ativa: editando.ativa, pessoaId: editando.pessoaId ?? null });
        setSaldoTxt(centavosParaCampo(editando.saldo));
      } else {
        setForm(FORM_VAZIO);
        setSaldoTxt("");
      }
    }
  }

  function setF<K extends keyof FormConta>(k: K, v: FormConta[K]) {
    setForm(prev => ({ ...prev, [k]: v }));
  }

  async function salvar() {
    if (!form.nome.trim() && !form.banco) return;
    const cl = COR_LETRA[form.banco] ?? { cor: "bg-muted-foreground", letra: "?" };
    const dados: Omit<Conta, "id"> = {
      banco:       form.banco,
      nome:        form.nome || tipoLabel[form.tipo],
      tipo:        form.tipo,
      saldo:       lerCentavosOuZero(saldoTxt),
      cor:         cl.cor,
      letra:       cl.letra,
      ultimaSync:  new Date().toISOString(),
      ativa:       form.ativa,
      pessoaId:    form.pessoaId ?? null,
    };
    try {
      if (editando) {
        await updateMutation.mutateAsync({ id: editando.id, dados });
      } else {
        await createMutation.mutateAsync(dados);
      }
      onOpenChange(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`Erro ao salvar conta: ${msg}`);
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editando ? "Editar Conta" : "Adicionar Conta"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5">
            <Label>Banco / Instituição</Label>
            <Select value={form.banco} onValueChange={v => setF("banco", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {BANCOS_LISTA.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tipo de Conta</Label>
            <Select value={form.tipo} onValueChange={v => setF("tipo", v as TipoConta)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="corrente">Corrente</SelectItem>
                <SelectItem value="poupanca">Poupança</SelectItem>
                <SelectItem value="investimento">Investimentos</SelectItem>
                <SelectItem value="cartao">Cartão</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <Label>Nome / Apelido</Label>
            <Input
              placeholder="Ex: Conta corrente principal"
              value={form.nome}
              onChange={e => setF("nome", e.target.value)}
            />
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <Label>Saldo atual (R$)</Label>
            <Input
              type="text" inputMode="decimal" placeholder="0,00"
              value={saldoTxt}
              onChange={e => setSaldoTxt(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <CampoPessoa id="conta-pessoa" value={form.pessoaId} onChange={v => setF("pessoaId", v)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancelar
          </Button>
          <Button
            onClick={salvar}
            disabled={isSaving}
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editando ? "Salvar" : "Adicionar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
