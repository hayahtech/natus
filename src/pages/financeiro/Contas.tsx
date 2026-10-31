import { useState } from "react";
import { CampoPessoa } from "@/components/Pessoa";
import { useFiltroPessoa } from "@/hooks/usePessoas";
import { filtrarPorPessoa } from "@/lib/pessoa";
import {
  Plus, Upload, Eye, EyeOff, RefreshCw, Pencil, Trash2,
  ArrowUpRight, ArrowDownLeft, Building2, Wallet, TrendingUp, CreditCard,
  FileUp, CheckCircle2, AlertCircle, Loader2,
} from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useContas, useCreateConta, useUpdateConta, useDeleteConta } from "@/hooks/useContas";
import type { Conta, TipoConta } from "@/stores/contaStore";

const tipoLabel: Record<TipoConta, string> = {
  corrente:     "Corrente",
  poupanca:     "Poupança",
  investimento: "Investimentos",
  cartao:       "Cartão",
};

const tipoIcon: Record<TipoConta, React.ElementType> = {
  corrente:     Wallet,
  poupanca:     Building2,
  investimento: TrendingUp,
  cartao:       CreditCard,
};

const neonByTipo: Record<TipoConta, string> = {
  corrente:     "neon-card",
  poupanca:     "neon-card-emerald",
  investimento: "neon-card-amber",
  cartao:       "neon-card-violet",
};

function fmtVal(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2 });
}

const BANCOS_LISTA = ["Nubank", "Itaú", "Bradesco", "Santander", "Caixa", "BB", "Inter", "C6", "XP", "BTG", "Outro"];

const COR_LETRA: Record<string, { cor: string; letra: string }> = {
  Nubank:    { cor: "bg-purple-600", letra: "N" },
  Itaú:      { cor: "bg-orange-500", letra: "I" },
  Bradesco:  { cor: "bg-red-600",    letra: "B" },
  Santander: { cor: "bg-red-700",    letra: "S" },
  Caixa:     { cor: "bg-blue-700",   letra: "C" },
  BB:        { cor: "bg-yellow-500", letra: "B" },
  Inter:     { cor: "bg-orange-400", letra: "I" },
  C6:        { cor: "bg-zinc-800",   letra: "C" },
  XP:        { cor: "bg-zinc-700",   letra: "X" },
  BTG:       { cor: "bg-blue-900",   letra: "B" },
  Outro:     { cor: "bg-gray-500",   letra: "?" },
};

type FormConta = Pick<Conta, "banco" | "nome" | "tipo" | "saldo" | "ativa" | "pessoaId">;
const FORM_VAZIO: FormConta = { banco: "Nubank", nome: "", tipo: "corrente", saldo: 0, ativa: true, pessoaId: null };

export default function Contas() {
  const navigate = useNavigate();
  const { data: todasContas = [], isLoading } = useContas();
  const { filtro: filtroPessoa } = useFiltroPessoa();
  const contas = filtrarPorPessoa(todasContas, filtroPessoa);
  const createMutation = useCreateConta();
  const updateMutation = useUpdateConta();
  const deleteMutation = useDeleteConta();

  const [mostrarSaldo, setMostrarSaldo] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState<TipoConta | "todas">("todas");
  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<Conta | null>(null);
  const [form, setForm] = useState<FormConta>(FORM_VAZIO);
  const [deletandoId, setDeletandoId] = useState<string | null>(null);

  // Invoice import state
  const [importInvoiceOpen, setImportInvoiceOpen] = useState(false);
  const [invoiceFiles, setInvoiceFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [parsedTransactions, setParsedTransactions] = useState<
    { id: string; data: string; descricao: string; categoria: string; valor: number }[]
  >([]);

  function abrirAdicionar() {
    setEditando(null);
    setForm(FORM_VAZIO);
    setDialogAberto(true);
  }

  function abrirEditar(c: Conta) {
    setEditando(c);
    setForm({ banco: c.banco, nome: c.nome, tipo: c.tipo, saldo: c.saldo, ativa: c.ativa, pessoaId: c.pessoaId ?? null });
    setDialogAberto(true);
  }

  function abrirImportarFatura(contaId: string) {
    void contaId;
    setInvoiceFiles([]);
    setParsedTransactions([]);
    setUploadProgress({});
    setImportInvoiceOpen(true);
  }

  function handleFileSelect(files: FileList | null) {
    if (!files) return;
    const newFiles = Array.from(files).filter(f => {
      const ext = f.name.toLowerCase().split(".").pop();
      return ["pdf", "csv", "xlsx", "xls"].includes(ext ?? "");
    });
    setInvoiceFiles(prev => [...prev, ...newFiles]);

    newFiles.forEach(file => {
      setUploadProgress(p => ({ ...p, [file.name]: 0 }));
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 30;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);
          const count = Math.floor(Math.random() * 8) + 3;
          const newTxs = Array.from({ length: count }).map((_, i) => ({
            id: `tx-${Date.now()}-${i}`,
            data: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
              .toISOString().split("T")[0],
            descricao: `Transação importada ${i + 1}`,
            categoria: ["Alimentação", "Transporte", "Saúde", "Lazer"][Math.floor(Math.random() * 4)],
            valor: Math.floor(Math.random() * 500) + 10,
          }));
          setParsedTransactions(prev => [...prev, ...newTxs]);
        }
        setUploadProgress(p => ({ ...p, [file.name]: Math.min(progress, 100) }));
      }, 300);
    });
  }

  function confirmarImportacao() {
    setImportInvoiceOpen(false);
    setInvoiceFiles([]);
    setParsedTransactions([]);
    navigate("/movimentacoes");
  }

  async function salvar() {
    if (!form.nome.trim() && !form.banco) return;
    const cl = COR_LETRA[form.banco] ?? { cor: "bg-gray-500", letra: "?" };
    const dados: Omit<Conta, "id"> = {
      banco:       form.banco,
      nome:        form.nome || tipoLabel[form.tipo],
      tipo:        form.tipo,
      saldo:       form.saldo,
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
      setDialogAberto(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`Erro ao salvar conta: ${msg}`);
    }
  }

  async function confirmarDelete() {
    if (!deletandoId) return;
    try {
      await deleteMutation.mutateAsync(deletandoId);
    } catch {
      toast.error("Erro ao remover conta.");
    }
    setDeletandoId(null);
  }

  function setF<K extends keyof FormConta>(k: K, v: FormConta[K]) {
    setForm(prev => ({ ...prev, [k]: v }));
  }

  const filtradas = contas.filter(c => filtroTipo === "todas" || c.tipo === filtroTipo);
  const ativas = contas.filter(c => c.ativa);
  const totalAtivo   = ativas.reduce((s, c) => s + c.saldo, 0);
  const totalInvest  = ativas.filter(c => c.tipo === "investimento").reduce((s, c) => s + c.saldo, 0);
  const totalLiquido = ativas.filter(c => c.tipo !== "investimento").reduce((s, c) => s + c.saldo, 0);
  const isSaving = createMutation.isPending || updateMutation.isPending;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Contas Bancárias</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{ativas.length} contas ativas</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/importar-extrato")}
            className="border-primary/40 text-primary hover:bg-primary/8 hover:border-primary gap-1.5 font-medium"
          >
            <Upload className="h-4 w-4" />
            Importar Extrato
          </Button>
          <Button
            size="sm"
            onClick={abrirAdicionar}
            className="bg-primary text-white hover:bg-primary/90 gap-1.5 font-semibold shadow-lg shadow-primary/20"
          >
            <Plus className="h-4 w-4" />
            Adicionar Conta
          </Button>
        </div>
      </div>

      {/* Hero: Patrimônio consolidado */}
      <HeroCard
        variant="teal-cyan"
        label="Patrimônio total consolidado"
        value={mostrarSaldo ? `R$ ${fmtVal(totalAtivo)}` : "R$ ••••••"}
        action={
          <button
            onClick={() => setMostrarSaldo(v => !v)}
            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
            title={mostrarSaldo ? "Ocultar saldos" : "Mostrar saldos"}
          >
            {mostrarSaldo ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </button>
        }
        badges={[
          `Disponível: ${mostrarSaldo ? `R$ ${fmtVal(totalLiquido)}` : "••••"}`,
          `Investido: ${mostrarSaldo ? `R$ ${fmtVal(totalInvest)}` : "••••"}`,
          `${ativas.length} contas ativas`,
        ]}
      />

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        {(["todas", "corrente", "poupanca", "investimento"] as const).map(f => (
          <button
            key={f}
            onClick={() => setFiltroTipo(f)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              filtroTipo === f
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            {f === "todas" ? "Todas" : tipoLabel[f]}
          </button>
        ))}
      </div>

      {/* Grid de contas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtradas.map(conta => {
          const Icon = tipoIcon[conta.tipo];
          return (
            <div
              key={conta.id}
              className={`${neonByTipo[conta.tipo]} rounded-xl p-4 space-y-3 ${!conta.ativa ? "opacity-50" : ""}`}
            >
              {/* Cabeçalho */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-lg ${conta.cor} flex items-center justify-center shrink-0`}>
                    <span className="text-white font-black text-sm">{conta.letra}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground leading-none">{conta.banco}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{conta.nome}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="text-[10px] gap-1">
                    <Icon className="h-2.5 w-2.5" />
                    {tipoLabel[conta.tipo]}
                  </Badge>
                  <button
                    onClick={() => abrirEditar(conta)}
                    className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => setDeletandoId(conta.id)}
                    className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Saldo */}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Saldo</p>
                <p className="text-xl font-bold text-foreground mt-0.5">
                  {mostrarSaldo ? `R$ ${fmtVal(conta.saldo)}` : "R$ ••••••"}
                </p>
              </div>

              {/* Rodapé */}
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <RefreshCw className="h-2.5 w-2.5" />
                  {new Date(conta.ultimaSync).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                </span>
                <div className="flex gap-1 flex-wrap justify-end">
                  <button
                    onClick={() => navigate("/movimentacoes")}
                    className="text-[11px] text-primary flex items-center gap-0.5 hover:underline"
                  >
                    <ArrowDownLeft className="h-3 w-3" /> Extrato
                  </button>
                  <span className="text-muted-foreground/40 text-xs">·</span>
                  {conta.tipo === "cartao" ? (
                    <button
                      onClick={() => abrirImportarFatura(conta.id)}
                      className="text-[11px] text-primary flex items-center gap-0.5 hover:underline"
                    >
                      <FileUp className="h-3 w-3" /> Fatura
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate("/importar-extrato")}
                      className="text-[11px] text-primary flex items-center gap-0.5 hover:underline"
                    >
                      <ArrowUpRight className="h-3 w-3" /> Importar
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Card "Adicionar nova conta" */}
        <div
          onClick={abrirAdicionar}
          className="neon-card rounded-xl p-4 flex flex-col items-center justify-center gap-2 min-h-[140px] border-dashed cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all group"
        >
          <div className="w-9 h-9 rounded-full border-2 border-dashed border-primary/40 flex items-center justify-center group-hover:border-primary/70 transition-colors">
            <Plus className="h-4 w-4 text-primary/60 group-hover:text-primary transition-colors" />
          </div>
          <p className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
            Adicionar conta
          </p>
        </div>
      </div>

      {/* Contas inativas */}
      {contas.some(c => !c.ativa) && (
        <p className="text-[11px] text-muted-foreground text-center">
          {contas.filter(c => !c.ativa).length} conta(s) inativa(s) ocultada(s) do saldo total.
        </p>
      )}

      {/* Dialog Adicionar/Editar Conta */}
      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar Conta" : "Adicionar Conta"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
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
            <div className="col-span-2 space-y-1.5">
              <Label>Nome / Apelido</Label>
              <Input
                placeholder="Ex: Conta corrente principal"
                value={form.nome}
                onChange={e => setF("nome", e.target.value)}
              />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Saldo atual (R$)</Label>
              <Input
                type="number" min={0} step={0.01} placeholder="0,00"
                value={form.saldo || ""}
                onChange={e => setF("saldo", parseFloat(e.target.value) || 0)}
              />
            </div>
            <div className="col-span-2">
              <CampoPessoa id="conta-pessoa" value={form.pessoaId} onChange={v => setF("pessoaId", v)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogAberto(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button
              onClick={salvar}
              disabled={isSaving}
              className="bg-primary text-white hover:bg-primary/90 gap-2"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editando ? "Salvar" : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog excluir */}
      <AlertDialog open={!!deletandoId} onOpenChange={v => !v && setDeletandoId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover conta?</AlertDialogTitle>
            <AlertDialogDescription>
              A conta será removida da lista. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarDelete}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog Importar Fatura de Cartão */}
      <Dialog open={importInvoiceOpen} onOpenChange={setImportInvoiceOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Importar Fatura de Cartão</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div
              className="rounded-xl border-2 border-dashed border-primary/30 p-6 text-center hover:border-primary/60 transition-colors cursor-pointer group"
              onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add("border-primary/60"); }}
              onDragLeave={e => { e.currentTarget.classList.remove("border-primary/60"); }}
              onDrop={e => { e.preventDefault(); handleFileSelect(e.dataTransfer.files); }}
              onClick={() => document.getElementById("invoice-file-input")?.click()}
            >
              <FileUp className="h-8 w-8 text-primary/40 group-hover:text-primary/60 mx-auto mb-2 transition-colors" />
              <p className="text-sm font-medium text-foreground">Arraste arquivos aqui ou clique para selecionar</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, CSV, Excel (.xlsx, .xls)</p>
              <input
                id="invoice-file-input"
                type="file" multiple
                accept=".pdf,.csv,.xlsx,.xls"
                onChange={e => handleFileSelect(e.target.files)}
                className="hidden"
              />
            </div>

            {invoiceFiles.length > 0 && (
              <div className="space-y-2">
                {invoiceFiles.map(file => (
                  <div key={file.name} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Progress value={uploadProgress[file.name] || 0} className="h-1.5 flex-1" />
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {Math.round(uploadProgress[file.name] || 0)}%
                        </span>
                      </div>
                    </div>
                    {uploadProgress[file.name] === 100 && (
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}

            {parsedTransactions.length > 0 && (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium text-primary">
                    {parsedTransactions.length} transações extraídas
                  </p>
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {parsedTransactions.slice(0, 5).map(tx => (
                    <div key={tx.id} className="text-xs flex justify-between text-muted-foreground">
                      <span>{tx.descricao}</span>
                      <span className="text-foreground font-medium">R$ {tx.valor.toFixed(2)}</span>
                    </div>
                  ))}
                  {parsedTransactions.length > 5 && (
                    <p className="text-xs text-muted-foreground text-center pt-1">
                      + {parsedTransactions.length - 5} mais
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="flex gap-2 p-2 rounded-lg bg-blue-500/10 border border-blue-200/20">
                <AlertCircle className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-blue-700 dark:text-blue-300">PDF: OCR para extrair dados automaticamente</p>
              </div>
              <div className="flex gap-2 p-2 rounded-lg bg-green-500/10 border border-green-200/20">
                <AlertCircle className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <p className="text-green-700 dark:text-green-300">CSV/Excel: Mapeie as colunas data, descrição e valor</p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setImportInvoiceOpen(false)}>Cancelar</Button>
            <Button
              onClick={confirmarImportacao}
              disabled={parsedTransactions.length === 0}
              className="bg-primary text-white hover:bg-primary/90"
            >
              Importar {parsedTransactions.length > 0 && `(${parsedTransactions.length})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
