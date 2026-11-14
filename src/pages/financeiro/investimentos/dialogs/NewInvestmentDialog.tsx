import { format } from "date-fns";
import { CampoPessoa } from "@/components/Pessoa";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { lerCentavosOuZero } from "@/lib/dinheiro";
import { cn } from "@/lib/utils";
import { CLASSES, INDEXADORES, IR_TYPES, LIQUIDEZ, type Investment } from "../types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (investment: Investment) => void;
}

export function NewInvestmentDialog({ open, onOpenChange, onCreate }: Props) {
  const [fName, setFName] = useState("");
  const [fPessoa, setFPessoa] = useState<string | null>(null);
  const [fClasse, setFClasse] = useState("");
  const [fSub, setFSub] = useState("");
  const [fInst, setFInst] = useState("");
  const [fIdx, setFIdx] = useState("");
  const [fDate, setFDate] = useState<Date | undefined>();
  const [fValue, setFValue] = useState("");
  const [fCurrent, setFCurrent] = useState("");
  const [fRate, setFRate] = useState("");
  const [fLiq, setFLiq] = useState("");
  const [fMaturity, setFMaturity] = useState<Date | undefined>();
  const [fIr, setFIr] = useState("");
  const [fAutoAporte, setFAutoAporte] = useState(false);
  const [fAporteVal, setFAporteVal] = useState("");
  const [fAporteDay, setFAporteDay] = useState("10");

  const resetForm = () => {
    setFName("");
    setFClasse("");
    setFSub("");
    setFInst("");
    setFIdx("");
    setFDate(undefined);
    setFValue("");
    setFCurrent("");
    setFRate("");
    setFLiq("");
    setFMaturity(undefined);
    setFIr("");
    setFAutoAporte(false);
    setFAporteVal("");
    setFAporteDay("10");
  };

  const handleCancel = () => {
    onOpenChange(false);
    resetForm();
  };

  const handleCreate = () => {
    const applied = lerCentavosOuZero(fValue);
    const current = lerCentavosOuZero(fCurrent) || applied;
    if (!fName || applied <= 0) {
      toast({ title: "Preencha nome e valor", variant: "destructive" });
      return;
    }
    const appliedDate = fDate ? format(fDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");
    const newInv: Investment = {
      id: `inv-${Date.now()}`,
      pessoaId: fPessoa,
      name: fName,
      classe: fClasse || "Outro",
      subclasse: fSub || "",
      institution: fInst,
      indexador: fIdx,
      applied_date: appliedDate,
      applied_value: applied,
      current_value: current,
      last_update: format(new Date(), "yyyy-MM-dd"),
      contracted_rate: fRate,
      liquidity: fLiq || "Diária",
      maturity_date: fMaturity ? format(fMaturity, "yyyy-MM-dd") : null,
      ir_type: fIr || "Outro",
      auto_aporte: fAutoAporte,
      aporte_monthly: lerCentavosOuZero(fAporteVal),
      aporte_day: parseInt(fAporteDay) || 10,
      movements: [
        { date: appliedDate, type: "aporte", value: applied, balance_after: applied, note: "Aplicação inicial" },
      ],
    };
    onCreate(newInv);
    onOpenChange(false);
    resetForm();
    toast({ title: "Investimento cadastrado! 📈" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo Investimento</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nome</Label>
            <Input
              value={fName}
              onChange={(e) => setFName(e.target.value)}
              placeholder="Ex: CDB Banco Inter 110% CDI"
              className="mt-1"
            />
          </div>
          <CampoPessoa id="inv-pessoa" value={fPessoa} onChange={setFPessoa} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Classe</Label>
              <Select
                value={fClasse}
                onValueChange={(v) => {
                  setFClasse(v);
                  setFSub("");
                }}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(CLASSES).map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Subclasse</Label>
              <Select value={fSub} onValueChange={setFSub} disabled={!fClasse}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {(CLASSES[fClasse] || []).map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Instituição</Label>
              <Input value={fInst} onChange={(e) => setFInst(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Indexador</Label>
              <Select value={fIdx} onValueChange={setFIdx}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {INDEXADORES.map((i) => (
                    <SelectItem key={i} value={i}>
                      {i}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Rentabilidade contratada</Label>
            <Input
              value={fRate}
              onChange={(e) => setFRate(e.target.value)}
              placeholder="Ex: 110% CDI, IPCA + 6,2%"
              className="mt-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Valor aplicado (R$)</Label>
              <Input type="text" inputMode="decimal" placeholder="0,00" value={fValue} onChange={(e) => setFValue(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Valor atual (R$)</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={fCurrent}
                onChange={(e) => setFCurrent(e.target.value)}
                placeholder="Igual ao aplicado"
                className="mt-1"
              />
            </div>
          </div>
          <div>
            <Label>Data de aplicação</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn("w-full mt-1 justify-start", !fDate && "text-muted-foreground")}
                >
                  <CalendarIcon className="h-4 w-4 mr-2" />
                  {fDate ? format(fDate, "dd/MM/yyyy") : "Selecionar"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={fDate} onSelect={setFDate} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Liquidez</Label>
              <Select value={fLiq} onValueChange={setFLiq}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {LIQUIDEZ.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>IR</Label>
              <Select value={fIr} onValueChange={setFIr}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {IR_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Vencimento (opcional)</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn("w-full mt-1 justify-start", !fMaturity && "text-muted-foreground")}
                >
                  <CalendarIcon className="h-4 w-4 mr-2" />
                  {fMaturity ? format(fMaturity, "dd/MM/yyyy") : "Sem vencimento"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={fMaturity}
                  onSelect={setFMaturity}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <Switch checked={fAutoAporte} onCheckedChange={setFAutoAporte} />
            <Label>Aporte mensal automático</Label>
          </div>
          {fAutoAporte && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Valor mensal (R$)</Label>
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={fAporteVal}
                  onChange={(e) => setFAporteVal(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Dia do mês</Label>
                <Input
                  type="number"
                  value={fAporteDay}
                  onChange={(e) => setFAporteDay(e.target.value)}
                  min="1"
                  max="28"
                  className="mt-1"
                />
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            Cancelar
          </Button>
          <Button onClick={handleCreate}>Cadastrar 📈</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
