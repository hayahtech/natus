import { fmt } from "@/lib/format";
import { centavosParaCampo, lerCentavosOuZero } from "@/lib/dinheiro";
import { CampoPessoa } from "@/components/Pessoa";
import { useFiltroPessoa } from "@/hooks/usePessoas";
import { filtrarPorPessoa } from "@/lib/pessoa";
import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Layers, Plus, Calculator, Trophy, Edit, Filter, X } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { type Consorcio, consorcioStatusLabels, consorcioStatusColors } from "@/data/consorcio-tipos";
import { useRegistros } from "@/hooks/useRegistros";
import { hojeLocal } from "@/lib/painel";
import { toast } from "@/hooks/use-toast";

const fmtDate = (d: string) => { const [y, m, day] = d.split("-"); return `${day}/${m}/${y}`; };

const bemLabels: Record<string, string> = {
  imovel: "Imóvel", veiculo: "Veículo", maquina: "Máquina", servico: "Serviço",
};

const taxaLabel = (c: Consorcio) => `${c.taxaAdministracao}% ${c.taxaTipo === "total" ? "total" : "a.m."}`;

function ProgressoConsorcio({ c, cheio }: { c: Consorcio; cheio?: boolean }) {
  const pct = c.prazoMeses > 0 ? Math.round(c.parcelasPagas / c.prazoMeses * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <Progress value={pct} className={cheio ? "h-2 flex-1" : "h-2 w-16"} />
      <span className="text-xs">{c.parcelasPagas}/{c.prazoMeses}</span>
    </div>
  );
}

function StatusConsorcio({ c }: { c: Consorcio }) {
  return (
    <Badge variant="outline" className={consorcioStatusColors[c.status] + " border-0 text-xs"}>
      {consorcioStatusLabels[c.status]}
    </Badge>
  );
}

function EditarConsorcio({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" aria-label="Editar consórcio" className="h-9 w-9 p-0" onClick={onClick}><Edit className="h-3.5 w-3.5" /></Button>
  );
}

// ── Lance Simulator ──
function SimuladorLance({ consorcio }: { consorcio?: Consorcio }) {
  const [valorLanceTxt, setValorLanceTxt] = useState("");
  const [fgtsTxt, setFgtsTxt] = useState("");
  const valorLance = lerCentavosOuZero(valorLanceTxt);
  const credito = consorcio?.valorCredito || 10000000; // centavos (R$ 100.000,00)
  const pctLance = credito > 0 ? (valorLance / credito * 100) : 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Calculator className="h-4 w-4" /> Simulação de Lance
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label>Valor do crédito</Label>
            <Input value={fmt(credito)} disabled />
          </div>
          <div className="space-y-1.5">
            <Label>Saldo FGTS (informativo)</Label>
            <Input type="text" inputMode="decimal" value={fgtsTxt} onChange={e => setFgtsTxt(e.target.value)} placeholder="0,00" />
          </div>
          <div className="space-y-1.5">
            <Label>Valor do lance pretendido</Label>
            <Input type="text" inputMode="decimal" value={valorLanceTxt} onChange={e => setValorLanceTxt(e.target.value)} placeholder="0,00" />
          </div>
        </div>
        {valorLance > 0 && (
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 space-y-2">
            <p className="text-sm">Com este lance você oferece <strong>{pctLance.toFixed(1)}%</strong> do crédito.</p>
            <Progress value={Math.min(pctLance, 100)} className="h-2" />
            <p className="text-xs text-muted-foreground">Lances médios dos últimos meses: informe manualmente para comparação</p>
            <Input placeholder="Ex: 25%, 30%, 28%" className="text-xs" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Form ──
type BemTipo = Consorcio["tipoBem"];
type FormaContemplacao = NonNullable<Consorcio["contemplacao"]>["forma"];

function NovoConsorcioForm({ inicial, onClose, onSave, salvando }: {
  inicial?: Consorcio;
  onClose: () => void;
  onSave: (c: Omit<Consorcio, "id">) => void;
  salvando: boolean;
}) {
  const [administradora, setAdministradora] = useState(inicial?.administradora ?? "");
  const [grupo, setGrupo] = useState(inicial?.grupo ?? "");
  const [cota, setCota] = useState(inicial?.cota ?? "");
  const [bem, setBem] = useState<BemTipo>(inicial?.tipoBem ?? "veiculo");
  const [credito, setCredito] = useState(centavosParaCampo(inicial?.valorCredito));
  const [prazo, setPrazo] = useState(inicial ? String(inicial.prazoMeses) : "72");
  const [parcelasPagas, setParcelasPagas] = useState(inicial ? String(inicial.parcelasPagas) : "0");
  const [taxa, setTaxa] = useState(inicial ? String(inicial.taxaAdministracao) : "");
  const [taxaTipo, setTaxaTipo] = useState<"mensal" | "total">(inicial?.taxaTipo ?? "total");
  const [parcela, setParcela] = useState(centavosParaCampo(inicial?.parcelaAtual));
  const [dataInicio, setDataInicio] = useState(inicial?.dataInicio ?? hojeLocal);
  const [contemplado, setContemplado] = useState(inicial?.contemplado ?? false);
  const [forma, setForma] = useState<FormaContemplacao>(inicial?.contemplacao?.forma ?? "sorteio");
  const [dataContemplacao, setDataContemplacao] = useState(inicial?.contemplacao?.data ?? "");
  const [valorLance, setValorLance] = useState(centavosParaCampo(inicial?.contemplacao?.valorLance));
  const [obs, setObs] = useState(inicial?.observacoes ?? "");
  const [pessoa, setPessoa] = useState<string | null>(inicial?.pessoaId ?? null);

  const salvar = () => {
    const valorCredito = lerCentavosOuZero(credito);
    const valorParcela = lerCentavosOuZero(parcela);
    const prazoMeses = parseInt(prazo) || 0;
    if (!administradora || valorCredito <= 0 || valorParcela <= 0 || prazoMeses <= 0) {
      toast({ title: "Preencha administradora, crédito, prazo e parcela", variant: "destructive" });
      return;
    }
    const pagas = Math.min(parseInt(parcelasPagas) || 0, prazoMeses);
    const lance = lerCentavosOuZero(valorLance) || undefined;
    onSave({
      nome: `Consórcio ${bemLabels[bem]}${grupo ? ` — grupo ${grupo}` : ""}`,
      administradora, tipoBem: bem, bemPretendido: bem, grupo, cota,
      valorCredito, valorParcela, parcelaAtual: valorParcela,
      prazoMeses, totalParcelas: prazoMeses, parcelasPagas: pagas,
      taxaAdministracao: Number(taxa.replace(",", ".")) || 0, taxaTipo, dataInicio,
      status: pagas >= prazoMeses ? "encerrado" : contemplado ? "contemplado" : "aguardando",
      contemplado,
      contemplacao: contemplado ? { forma, data: dataContemplacao || dataInicio, valorLance: lance } : undefined,
      lance: contemplado ? lance : undefined,
      observacoes: obs || undefined,
      pessoaId: pessoa,
    });
  };

  return (
    <ScrollArea className="max-h-[70vh]">
      <div className="space-y-4 pr-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Administradora</Label>
            <Input value={administradora} onChange={e => setAdministradora(e.target.value)} placeholder="Ex: Porto Seguro Consórcios" />
          </div>
          <div className="space-y-1.5"><Label>Grupo</Label><Input value={grupo} onChange={e => setGrupo(e.target.value)} placeholder="G-XXXX" /></div>
          <div className="space-y-1.5"><Label>Cota</Label><Input value={cota} onChange={e => setCota(e.target.value)} placeholder="C-XXXX" /></div>
          <div className="space-y-1.5">
            <Label>Bem pretendido</Label>
            <Select value={bem} onValueChange={v => setBem(v as BemTipo)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(bemLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Valor do crédito</Label><Input type="text" inputMode="decimal" value={credito} onChange={e => setCredito(e.target.value)} placeholder="0,00" /></div>
          <div className="space-y-1.5"><Label>Prazo (meses)</Label><Input type="number" value={prazo} onChange={e => setPrazo(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Parcelas já pagas</Label><Input type="number" value={parcelasPagas} onChange={e => setParcelasPagas(e.target.value)} /></div>
          <div className="space-y-1.5">
            <Label>Taxa de administração (%)</Label>
            <div className="flex gap-2">
              <Input type="number" step="0.1" className="flex-1" value={taxa} onChange={e => setTaxa(e.target.value)} />
              <Select value={taxaTipo} onValueChange={v => setTaxaTipo(v as "mensal" | "total")}>
                <SelectTrigger aria-label="Tipo da taxa" className="w-24"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="total">% total</SelectItem>
                  <SelectItem value="mensal">% a.m.</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5"><Label>Parcela atual</Label><Input type="text" inputMode="decimal" value={parcela} onChange={e => setParcela(e.target.value)} placeholder="0,00" /></div>
          <div className="space-y-1.5"><Label>Data de início</Label><Input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} /></div>
        </div>

        <Separator />
        <div className="flex items-center gap-2">
          <Switch checked={contemplado} onCheckedChange={setContemplado} />
          <Label>Foi contemplado?</Label>
        </div>
        {contemplado && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Forma</Label>
              <Select value={forma} onValueChange={v => setForma(v as FormaContemplacao)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sorteio">Sorteio</SelectItem>
                  <SelectItem value="lance_livre">Lance livre</SelectItem>
                  <SelectItem value="lance_fixo">Lance fixo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Data da contemplação</Label><Input type="date" value={dataContemplacao} onChange={e => setDataContemplacao(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Valor do lance</Label><Input type="text" inputMode="decimal" value={valorLance} onChange={e => setValorLance(e.target.value)} placeholder="0,00" /></div>
          </div>
        )}

        <CampoPessoa id="consorcio-pessoa" value={pessoa} onChange={setPessoa} />

        <div className="space-y-1.5">
          <Label>Observações</Label>
          <Textarea rows={2} value={obs} onChange={e => setObs(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={salvar} disabled={salvando} className="gap-1"><Layers className="h-4 w-4" /> {inicial ? "Salvar alterações" : "Salvar Consórcio"}</Button>
        </div>
      </div>
    </ScrollArea>
  );
}

// ── Main ──
export default function Consorcios() {
  const { itens: todosConsorcios, criar, atualizar } = useRegistros<Consorcio>("consorcio");
  const { filtro: filtroPessoa } = useFiltroPessoa();
  const items = filtrarPorPessoa(todosConsorcios, filtroPessoa);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState<Consorcio | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("todos");
  const [selectedSimId] = useState<string | undefined>();
  const selectedSim = items.find(c => c.id === selectedSimId) ?? items.find(c => c.status === "aguardando");

  const fecharForm = () => { setShowForm(false); setEditando(null); };

  const salvarConsorcio = (c: Omit<Consorcio, "id">) => {
    const opts = {
      onSuccess: () => { fecharForm(); toast({ title: "Consórcio salvo" }); },
      onError: (e: Error) => toast({ title: "Não foi possível salvar", description: e.message, variant: "destructive" }),
    };
    if (editando) atualizar.mutate({ ...editando, ...c, id: editando.id }, opts);
    else criar.mutate(c, opts);
  };

  const filtered = useMemo(() => {
    if (filterStatus === "todos") return items;
    return items.filter(c => c.status === filterStatus);
  }, [items, filterStatus]);

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Layers className="h-6 w-6 text-primary" /> Consórcios
          </h1>
          <p className="text-sm text-muted-foreground">Gestão de consórcios com simulação de lance e controle de contemplação</p>
        </div>
        <Dialog open={showForm || !!editando} onOpenChange={(v) => { if (!v) fecharForm(); else setShowForm(true); }}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> Novo Consórcio</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>{editando ? "Editar Consórcio" : "Cadastrar Consórcio"}</DialogTitle></DialogHeader>
            <NovoConsorcioForm key={editando?.id ?? "novo"} inicial={editando ?? undefined} onClose={fecharForm} onSave={salvarConsorcio} salvando={criar.isPending || atualizar.isPending} />
          </DialogContent>
        </Dialog>
      </div>

      {(() => {
        const totalCredito = items.reduce((s, c) => s + c.valorCredito, 0);
        const totalPago = items.reduce((s, c) => s + c.parcelaAtual * c.parcelasPagas, 0);
        const aguardando = items.filter(c => c.status === "aguardando").length;
        const contemplados = items.filter(c => c.status === "contemplado" || c.status === "bem_adquirido").length;
        return (
          <HeroCard
            variant="amber-lime"
            label="Total em créditos de consórcio"
            value={fmt(totalCredito)}
            badges={[
              `Total pago: ${fmt(totalPago)}`,
              `${aguardando} aguardando contemplação`,
              `${contemplados} contemplado${contemplados !== 1 ? "s" : ""}`,
            ]}
          />
        );
      })()}
      <SimuladorLance consorcio={selectedSim} />

      {/* Filter */}
      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger aria-label="Filtrar por situação" className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {Object.entries(consorcioStatusLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            {filterStatus !== "todos" && (
              <Button variant="ghost" size="sm" className="h-8 text-xs gap-1" onClick={() => setFilterStatus("todos")}><X className="h-3 w-3" /> Limpar</Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabela (md+) / cartões (abaixo de md) */}
      <Card>
        <CardContent className="p-0">
          <div className="hidden md:block">
            <ScrollArea className="w-full">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Administradora</TableHead>
                    <TableHead>Grupo/Cota</TableHead>
                    <TableHead>Bem</TableHead>
                    <TableHead className="text-right">Crédito</TableHead>
                    <TableHead className="text-right">Parcela</TableHead>
                    <TableHead>Progresso</TableHead>
                    <TableHead>Taxa Adm.</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-20">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(c => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium text-sm">{c.administradora}</TableCell>
                      <TableCell className="text-xs">{c.grupo} / {c.cota}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{bemLabels[c.bemPretendido]}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{fmt(c.valorCredito)}</TableCell>
                      <TableCell className="text-right text-sm">{fmt(c.parcelaAtual)}</TableCell>
                      <TableCell><ProgressoConsorcio c={c} /></TableCell>
                      <TableCell className="text-xs">{taxaLabel(c)}</TableCell>
                      <TableCell><StatusConsorcio c={c} /></TableCell>
                      <TableCell>
                        <div className="flex gap-1"><EditarConsorcio onClick={() => setEditando(c)} /></div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>

          <ul className="md:hidden divide-y divide-border">
            {filtered.map(c => (
              <li key={c.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm break-words">{c.administradora}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{c.grupo} / {c.cota}</p>
                  </div>
                  <StatusConsorcio c={c} />
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <p className="text-muted-foreground">Crédito</p>
                    <p className="font-mono-numbers text-sm font-medium">{fmt(c.valorCredito)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Parcela</p>
                    <p className="font-mono-numbers text-sm">{fmt(c.parcelaAtual)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Bem</p>
                    <Badge variant="outline" className="text-xs mt-0.5">{bemLabels[c.bemPretendido]}</Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Taxa Adm.</p>
                    <p>{taxaLabel(c)}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Progresso</p>
                  <ProgressoConsorcio c={c} cheio />
                </div>
                <div className="flex justify-end"><EditarConsorcio onClick={() => setEditando(c)} /></div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Contemplation details */}
      {items.filter(c => c.contemplado && c.contemplacao).map(c => (
        <Card key={c.id}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" /> Contemplação — {c.administradora} ({c.grupo}/{c.cota})
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <div className="flex justify-between"><span className="text-muted-foreground">Forma</span><span className="capitalize">{c.contemplacao!.forma.replace("_", " ")}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Data</span><span>{fmtDate(c.contemplacao!.data)}</span></div>
            {c.contemplacao!.valorLance && (
              <div className="flex justify-between"><span className="text-muted-foreground">Valor do lance</span><span className="font-medium">{fmt(c.contemplacao!.valorLance)} ({(c.contemplacao!.valorLance / c.valorCredito * 100).toFixed(1)}%)</span></div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
