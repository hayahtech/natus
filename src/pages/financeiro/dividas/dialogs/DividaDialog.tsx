import { useState } from "react";
import { useRegistros } from "@/hooks/useRegistros";
import { toast } from "@/hooks/use-toast";
import { fmt } from "@/lib/format";
import { centavosParaCampo, lerCentavosOuZero } from "@/lib/dinheiro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FORM_VAZIO, TIPO_LABELS, type Divida, type TipoDivida } from "../types";
import { falhou } from "../utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** dívida em edição; null = nova */
  editando: Divida | null;
}

function montarForm(editando: Divida | null): Omit<Divida, "id"> {
  if (!editando) return FORM_VAZIO;
  const { id: _id, ...rest } = editando;
  return rest;
}

/** Formulário com estado próprio: monta de novo a cada abertura do diálogo. */
function DividaForm({ editando, onClose }: { editando: Divida | null; onClose: () => void }) {
  const { criar, atualizar } = useRegistros<Divida>("divida");
  const [form, setForm] = useState<Omit<Divida, "id">>(() => montarForm(editando));
  const [parcelaTxt, setParcelaTxt] = useState(() => (editando ? centavosParaCampo(editando.parcela) : ""));

  function setF<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm(prev => ({ ...prev, [k]: v }));
  }

  function salvar() {
    if (!form.descricao.trim()) return;
    const opts = {
      onSuccess: () => { onClose(); toast({ title: editando ? "Dívida atualizada" : "Dívida adicionada" }); },
      onError: falhou("salvar"),
    };
    const dados = { ...form, parcela: lerCentavosOuZero(parcelaTxt) };
    if (editando) atualizar.mutate({ ...dados, id: editando.id }, opts);
    else criar.mutate(dados, opts);
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{editando ? "Editar Dívida" : "Nova Dívida"}</DialogTitle>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-4 py-2">
        {/* Descrição */}
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="descricao">Descrição *</Label>
          <Input
            id="descricao"
            placeholder="Ex: Financiamento Honda Civic"
            value={form.descricao}
            onChange={e => setF("descricao", e.target.value)}
          />
        </div>

        {/* Banco */}
        <div className="space-y-1.5">
          <Label htmlFor="banco">Banco / Credor</Label>
          <Input
            id="banco"
            placeholder="Ex: Itaú"
            value={form.banco}
            onChange={e => setF("banco", e.target.value)}
          />
        </div>

        {/* Tipo */}
        <div className="space-y-1.5">
          <Label>Tipo</Label>
          <Select value={form.tipo} onValueChange={v => setF("tipo", v as TipoDivida)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {(Object.entries(TIPO_LABELS) as [TipoDivida, string][]).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Parcela */}
        <div className="space-y-1.5">
          <Label htmlFor="parcela">Valor da Parcela (R$)</Label>
          <Input
            id="parcela"
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={parcelaTxt}
            onChange={e => setParcelaTxt(e.target.value)}
          />
        </div>

        {/* Qtde parcelas */}
        <div className="space-y-1.5">
          <Label htmlFor="ptotal">Qtde de Parcelas (0 = rotativo)</Label>
          <Input
            id="ptotal"
            type="number"
            min={0}
            placeholder="0"
            value={form.parcelasTotal || ""}
            onChange={e => setF("parcelasTotal", parseInt(e.target.value) || 0)}
          />
        </div>

        {/* Pagas */}
        {form.parcelasTotal > 0 && (
          <div className="space-y-1.5">
            <Label htmlFor="ppagas">Parcelas já pagas</Label>
            <Input
              id="ppagas"
              type="number"
              min={0}
              max={form.parcelasTotal}
              placeholder="0"
              value={form.parcelaAtual || ""}
              onChange={e => setF("parcelaAtual", Math.min(parseInt(e.target.value) || 0, form.parcelasTotal))}
            />
          </div>
        )}

        {/* Dia vencimento */}
        <div className="space-y-1.5">
          <Label htmlFor="dia">Dia do Vencimento</Label>
          <Input
            id="dia"
            type="number"
            min={1}
            max={31}
            placeholder="10"
            value={form.diaVencimento || ""}
            onChange={e => setF("diaVencimento", parseInt(e.target.value) || 1)}
          />
        </div>

        {/* Juros */}
        <div className="space-y-1.5">
          <Label htmlFor="juros">Taxa de Juros (% a.m.)</Label>
          <Input
            id="juros"
            type="number"
            min={0}
            step={0.01}
            placeholder="0,00"
            value={form.taxaJuros || ""}
            onChange={e => setF("taxaJuros", Number(e.target.value.replace(",", ".")) || 0)}
          />
        </div>
      </div>

      {/* Preview residual */}
      {lerCentavosOuZero(parcelaTxt) > 0 && (
        <div className="rounded-lg bg-muted/40 px-4 py-3 text-sm flex justify-between">
          <span className="text-muted-foreground">Saldo devedor estimado:</span>
          <strong className="text-foreground">
            {fmt(form.parcelasTotal > 0
              ? lerCentavosOuZero(parcelaTxt) * (form.parcelasTotal - form.parcelaAtual)
              : lerCentavosOuZero(parcelaTxt))}
          </strong>
        </div>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button onClick={salvar} disabled={criar.isPending || atualizar.isPending} className="bg-primary text-primary-foreground hover:bg-primary/90">
          {criar.isPending || atualizar.isPending ? "Salvando…" : editando ? "Salvar alterações" : "Adicionar dívida"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function DividaDialog({ open, onOpenChange, editando }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DividaForm editando={editando} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
