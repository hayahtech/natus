import { useState } from "react";
import { fmt } from "@/lib/format";
import { arredondar, lerCentavosOuZero } from "@/lib/dinheiro";
import { CampoPessoa } from "@/components/Pessoa";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "@/hooks/use-toast";
import { format, differenceInMonths, addMonths } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { metaEmojis, metaCategories, metaColors } from "@/data/metas-config";
import { useCreateMeta, useAddAporte } from "@/hooks/useMetas";
import { useContas } from "@/hooks/useContas";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NovaMetaDialog({ open, onOpenChange }: Props) {
  const createMeta = useCreateMeta();
  const addAporte = useAddAporte();
  const { data: contas = [] } = useContas();
  const contasAtivas = contas.filter(c => c.ativa && c.tipo !== "cartao");

  const [formPessoa, setFormPessoa] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formEmoji, setFormEmoji] = useState("🎯");
  const [formCategory, setFormCategory] = useState("");
  const [formTarget, setFormTarget] = useState("");
  const [formInitial, setFormInitial] = useState("");
  const [formInstrument, setFormInstrument] = useState("");
  const [formDate, setFormDate] = useState<Date | undefined>();
  const [formPriority, setFormPriority] = useState<"alta" | "media" | "baixa">("media");
  const [formColor, setFormColor] = useState(metaColors[0]);
  const [formObs, setFormObs] = useState("");
  const [formMonthlySlider, setFormMonthlySlider] = useState([100000]); // centavos (R$ 1.000)

  const resetForm = () => {
    setFormName(""); setFormEmoji("🎯"); setFormCategory(""); setFormTarget(""); setFormInitial("");
    setFormInstrument(""); setFormDate(undefined); setFormPriority("media"); setFormColor(metaColors[0]); setFormObs(""); setFormPessoa(null);
  };

  const handleCreateMeta = async () => {
    const target = lerCentavosOuZero(formTarget);
    const initial = lerCentavosOuZero(formInitial);
    if (!formName || target <= 0) { toast({ title: "Preencha nome e valor da meta", variant: "destructive" }); return; }
    // data_alvo é obrigatória no banco: sem prazo informado, usa 12 meses à frente
    const dataAlvo = format(formDate ?? addMonths(new Date(), 12), "yyyy-MM-dd");
    try {
      const meta = await createMeta.mutateAsync({
        nome: formName, emoji: formEmoji, categoria: formCategory || "Outros",
        valorAlvo: target, valorAtual: 0, dataAlvo, prioridade: formPriority, cor: formColor,
        instrumento: formInstrument, observacao: formObs || undefined, status: "em_andamento",
        aporteMensal: formMonthlySlider[0] || 0,
        pessoaId: formPessoa,
      });
      if (initial > 0) {
        await addAporte.mutateAsync({ metaId: meta.id, aporte: { data: format(new Date(), "yyyy-MM-dd"), valor: initial, instrumento: formInstrument, observacao: "Saldo inicial" } });
      }
      onOpenChange(false); resetForm();
      toast({ title: "Meta criada com sucesso! 🎯" });
    } catch (e) {
      toast({ title: "Não foi possível criar a meta", description: (e as Error).message, variant: "destructive" });
    }
  };

  const formTargetNum = lerCentavosOuZero(formTarget);
  const formInitialNum = lerCentavosOuZero(formInitial);
  const formMonthsToTarget = formDate ? Math.max(1, differenceInMonths(formDate, new Date())) : null;
  const formMonthlyNeeded = formMonthsToTarget ? arredondar((formTargetNum - formInitialNum) / formMonthsToTarget) : null;
  const formMonthsWithSlider = formMonthlySlider[0] > 0 ? Math.ceil((formTargetNum - formInitialNum) / formMonthlySlider[0]) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Nova Meta Financeira</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Ícone</Label>
            <div className="flex gap-2 flex-wrap mt-1">
              {metaEmojis.map(e => (
                <button key={e} onClick={() => setFormEmoji(e)} className={cn("text-2xl p-1.5 rounded-lg border transition-colors", formEmoji === e ? "border-primary bg-primary/10" : "border-transparent hover:bg-muted")}>{e}</button>
              ))}
            </div>
          </div>
          <div><Label>Nome da meta</Label><Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="Ex: Viagem para Europa" className="mt-1" /></div>
          <div><Label>Categoria</Label>
            <Select value={formCategory} onValueChange={setFormCategory}><SelectTrigger className="mt-1"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>{metaCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><Label>Valor total (R$)</Label><Input type="text" inputMode="decimal" value={formTarget} onChange={e => setFormTarget(e.target.value)} placeholder="0,00" className="mt-1" /></div>
            <div><Label>Já guardado (R$)</Label><Input type="text" inputMode="decimal" value={formInitial} onChange={e => setFormInitial(e.target.value)} placeholder="0,00" className="mt-1" /></div>
          </div>
          <div><Label>Conta vinculada</Label>
            <Select value={formInstrument} onValueChange={setFormInstrument}><SelectTrigger className="mt-1"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>{contasAtivas.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent></Select>
          </div>
          <div>
            <Label>Data alvo (opcional)</Label>
            <Popover><PopoverTrigger asChild>
              <Button variant="outline" className={cn("w-full mt-1 justify-start", !formDate && "text-muted-foreground")}>
                <CalendarIcon className="h-4 w-4 mr-2" />{formDate ? format(formDate, "dd/MM/yyyy") : "Selecionar data"}
              </Button>
            </PopoverTrigger>
              <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={formDate} onSelect={setFormDate} initialFocus className="p-3 pointer-events-auto" /></PopoverContent>
            </Popover>
          </div>
          <div><Label>Prioridade</Label>
            <Select value={formPriority} onValueChange={v => setFormPriority(v as "alta" | "media" | "baixa")}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="alta">Alta</SelectItem><SelectItem value="media">Média</SelectItem><SelectItem value="baixa">Baixa</SelectItem></SelectContent></Select>
          </div>
          <div><Label>Cor do card</Label>
            <div className="flex gap-2 mt-1 flex-wrap">{metaColors.map(c => (
              <button key={c} aria-label="Escolher cor do card" onClick={() => setFormColor(c)} className={cn("h-8 w-8 rounded-full border-2 transition-transform", formColor === c ? "scale-125 border-foreground" : "border-transparent")} style={{ background: `hsl(${c})` }} />
            ))}</div>
          </div>
          <CampoPessoa id="meta-pessoa" value={formPessoa} onChange={setFormPessoa} />
          <div><Label>Observações</Label><Textarea value={formObs} onChange={e => setFormObs(e.target.value)} className="mt-1" /></div>

          {/* Auto calculation */}
          {formTargetNum > 0 && (
            <Card className="bg-muted/50">
              <CardContent className="pt-4 space-y-3">
                <p className="text-sm font-medium text-foreground">📊 Simulação</p>
                {formMonthlyNeeded !== null && (
                  <p className="text-sm text-muted-foreground">
                    Para atingir no prazo: <span className="font-semibold text-foreground">{fmt(formMonthlyNeeded)}/mês</span>
                  </p>
                )}
                <div>
                  <Label className="text-xs">Simular aporte mensal: {fmt(formMonthlySlider[0])}</Label>
                  <Slider min={10000} max={Math.max(formTargetNum, 500000)} step={10000} value={formMonthlySlider} onValueChange={setFormMonthlySlider} className="mt-2" />
                  {formMonthsWithSlider !== null && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Com {fmt(formMonthlySlider[0])}/mês → atinge em <span className="font-semibold text-foreground">{formMonthsWithSlider} meses</span> ({format(addMonths(new Date(), formMonthsWithSlider), "dd/MM/yyyy")})
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={handleCreateMeta} disabled={createMeta.isPending}>Criar Meta 🎯</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
