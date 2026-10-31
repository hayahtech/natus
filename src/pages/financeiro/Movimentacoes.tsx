import { useState } from "react";
import {
  Plus, Upload, ArrowUpRight, ArrowDownLeft, ArrowLeftRight,
  Search, ChevronDown, MoreHorizontal, TrendingUp, TrendingDown, Minus,
  Pencil, Trash2,
} from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { useNavigate } from "react-router-dom";

type TipoTx = "receita" | "despesa" | "transferencia";

interface Transacao {
  id: string;
  data: string;
  descricao: string;
  categoria: string;
  conta: string;
  tipo: TipoTx;
  valor: number;
  status: "confirmada" | "pendente";
}

const categoriaEmoji: Record<string, string> = {
  Salário: "💼", Freelance: "💻", Investimentos: "📈",
  Alimentação: "🍔", Moradia: "🏠", Transporte: "🚗",
  Saúde: "🏥", Lazer: "🎬", Educação: "📚",
  Assinaturas: "📱", Roupas: "👕", Outros: "📦",
  Transferência: "↔️",
};

const mockTx: Transacao[] = [
  { id: "1",  data: "2026-04-25", descricao: "Salário Abril",          categoria: "Salário",       conta: "Nubank CC",    tipo: "receita",      valor: 8500,  status: "confirmada" },
  { id: "2",  data: "2026-04-24", descricao: "iFood",                  categoria: "Alimentação",   conta: "Nubank CC",    tipo: "despesa",      valor: 68.90, status: "confirmada" },
  { id: "3",  data: "2026-04-24", descricao: "Uber",                   categoria: "Transporte",    conta: "Nubank CC",    tipo: "despesa",      valor: 32.40, status: "confirmada" },
  { id: "4",  data: "2026-04-23", descricao: "Transferência Poupança", categoria: "Transferência", conta: "Itaú CC",      tipo: "transferencia",valor: 1000,  status: "confirmada" },
  { id: "5",  data: "2026-04-22", descricao: "Netflix",                categoria: "Assinaturas",   conta: "Nubank CC",    tipo: "despesa",      valor: 44.90, status: "confirmada" },
  { id: "6",  data: "2026-04-22", descricao: "Spotify",                categoria: "Assinaturas",   conta: "Nubank CC",    tipo: "despesa",      valor: 21.90, status: "confirmada" },
  { id: "7",  data: "2026-04-21", descricao: "Freelance design",       categoria: "Freelance",     conta: "Inter",        tipo: "receita",      valor: 2200,  status: "confirmada" },
  { id: "8",  data: "2026-04-20", descricao: "Supermercado Extra",     categoria: "Alimentação",   conta: "Itaú CC",      tipo: "despesa",      valor: 347.80,status: "confirmada" },
  { id: "9",  data: "2026-04-19", descricao: "Academia SmartFit",      categoria: "Saúde",         conta: "Nubank CC",    tipo: "despesa",      valor: 99.90, status: "confirmada" },
  { id: "10", data: "2026-04-18", descricao: "Cinema + jantar",        categoria: "Lazer",         conta: "Nubank CC",    tipo: "despesa",      valor: 156.00,status: "confirmada" },
  { id: "11", data: "2026-04-17", descricao: "Farmácia",               categoria: "Saúde",         conta: "Itaú CC",      tipo: "despesa",      valor: 89.50, status: "confirmada" },
  { id: "12", data: "2026-04-16", descricao: "Dividendos ITSA4",       categoria: "Investimentos", conta: "Inter",        tipo: "receita",      valor: 312.40,status: "confirmada" },
  { id: "13", data: "2026-04-15", descricao: "Conta de luz",           categoria: "Moradia",       conta: "Itaú CC",      tipo: "despesa",      valor: 187.60,status: "confirmada" },
  { id: "14", data: "2026-04-14", descricao: "Roupas C&A",             categoria: "Roupas",        conta: "Nubank CC",    tipo: "despesa",      valor: 230.00,status: "pendente"   },
  { id: "15", data: "2026-04-13", descricao: "Curso Udemy",            categoria: "Educação",      conta: "Nubank CC",    tipo: "despesa",      valor: 59.90, status: "confirmada" },
];

const TIPOS: { key: TipoTx | "todas"; label: string }[] = [
  { key: "todas",        label: "Todas"         },
  { key: "receita",      label: "Receitas"      },
  { key: "despesa",      label: "Despesas"      },
  { key: "transferencia",label: "Transferências"},
];

function fmtVal(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtData(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

type ChaveOrdem = "data" | "descricao" | "categoria" | "conta" | "tipo" | "status" | "valor";
const COLUNAS: { key: string; label: string; sortable: boolean; align?: "right" }[] = [
  { key: "data", label: "Data", sortable: true },
  { key: "descricao", label: "Descrição", sortable: true },
  { key: "categoria", label: "Categoria", sortable: true },
  { key: "conta", label: "Conta", sortable: true },
  { key: "tipo", label: "Tipo", sortable: true },
  { key: "status", label: "Status", sortable: true },
  { key: "valor", label: "Valor", sortable: true, align: "right" },
  { key: "acoes", label: "", sortable: false },
];

const CATEGORIAS = ["Salário","Freelance","Investimentos","Alimentação","Moradia","Transporte","Saúde","Lazer","Educação","Assinaturas","Roupas","Outros","Transferência"];
const CONTAS_LIST = ["Nubank CC","Itaú CC","Inter","Bradesco CC"];

const FORM_TX_VAZIO = { descricao: "", categoria: "Alimentação", conta: "Nubank CC", tipo: "despesa" as TipoTx, valor: 0, data: new Date().toISOString().split("T")[0], status: "confirmada" as "confirmada" | "pendente" };

export default function Movimentacoes() {
  const navigate = useNavigate();
  const [txs, setTxs] = useState<Transacao[]>(mockTx);
  const [filtroTipo, setFiltroTipo] = useState<TipoTx | "todas">("todas");
  const [busca, setBusca] = useState("");
  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<Transacao | null>(null);
  const [form, setForm] = useState(FORM_TX_VAZIO);
  const [deletandoId, setDeletandoId] = useState<string | null>(null);
  const [ordem, setOrdem] = useState<{ chave: ChaveOrdem; dir: "asc" | "desc" }>({ chave: "data", dir: "desc" });

  const receitas  = txs.filter(t => t.tipo === "receita").reduce((s, t) => s + t.valor, 0);
  const despesas  = txs.filter(t => t.tipo === "despesa").reduce((s, t) => s + t.valor, 0);
  const saldo     = receitas - despesas;

  const filtradas = txs.filter(t => {
    const matchTipo  = filtroTipo === "todas" || t.tipo === filtroTipo;
    const matchBusca = !busca || t.descricao.toLowerCase().includes(busca.toLowerCase()) || t.categoria.toLowerCase().includes(busca.toLowerCase());
    return matchTipo && matchBusca;
  });

  const ordenadas = [...filtradas].sort((a, b) => {
    const k = ordem.chave;
    const cmp = k === "valor" ? a.valor - b.valor : String(a[k]).localeCompare(String(b[k]), "pt-BR");
    return ordem.dir === "asc" ? cmp : -cmp;
  });
  const saldoFiltrado = ordenadas.reduce(
    (s, t) => s + (t.tipo === "receita" ? t.valor : t.tipo === "despesa" ? -t.valor : 0), 0);

  function alternarOrdem(chave: ChaveOrdem) {
    setOrdem(o => o.chave === chave ? { chave, dir: o.dir === "asc" ? "desc" : "asc" } : { chave, dir: chave === "valor" || chave === "data" ? "desc" : "asc" });
  }

  function abrirNova() {
    setEditando(null);
    setForm(FORM_TX_VAZIO);
    setDialogAberto(true);
  }
  function abrirEditar(t: Transacao) {
    setEditando(t);
    const { id: _id, ...rest } = t;
    setForm(rest);
    setDialogAberto(true);
  }
  function salvar() {
    if (!form.descricao.trim()) return;
    if (editando) {
      setTxs(prev => prev.map(t => t.id === editando.id ? { ...form, id: t.id } : t));
    } else {
      setTxs(prev => [{ ...form, id: Date.now().toString() }, ...prev]);
    }
    setDialogAberto(false);
  }
  function confirmarDelete() {
    if (deletandoId) setTxs(prev => prev.filter(t => t.id !== deletandoId));
    setDeletandoId(null);
  }
  function setF<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm(prev => ({ ...prev, [k]: v }));
  }

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Header + CTAs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Movimentações</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Abril 2026 · {mockTx.length} transações</p>
        </div>
        <div className="flex gap-2">
          {/* Importar — destaque secundário mas visível */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/importar-extrato")}
            className="border-primary/40 text-primary hover:bg-primary/8 hover:border-primary gap-1.5 font-medium"
          >
            <Upload className="h-4 w-4" />
            Importar PDF / CSV
          </Button>

          {/* Nova Movimentação — CTA principal */}
          <Button
            size="sm"
            onClick={abrirNova}
            className="bg-primary text-white hover:bg-primary/90 gap-1.5 font-semibold shadow-lg shadow-primary/20"
          >
            <Plus className="h-4 w-4" />
            Nova Movimentação
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <HeroCard
        variant="blue-violet"
        label="Saldo do mês"
        value={`R$ ${fmtVal(saldo)}`}
        badges={[
          `↑ Receitas: R$ ${fmtVal(receitas)}`,
          `↓ Despesas: R$ ${fmtVal(despesas)}`,
          `${mockTx.length} transações`,
        ]}
      />

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Buscar descrição ou categoria…"
            value={busca}
            onChange={e => setBusca(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {TIPOS.map(t => (
            <button
              key={t.key}
              onClick={() => setFiltroTipo(t.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                filtroTipo === t.key
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/40"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabela estilo planilha */}
      <div className="neon-card rounded-xl overflow-hidden">
        <div className="overflow-auto max-h-[60vh]">
          <table className="w-full border-collapse text-sm tabular-nums">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {COLUNAS.map(c => (
                  <th
                    key={c.key}
                    onClick={() => c.sortable && alternarOrdem(c.key as ChaveOrdem)}
                    className={`px-3 py-2.5 font-semibold border-b border-r border-border last:border-r-0 whitespace-nowrap select-none ${
                      c.align === "right" ? "text-right" : "text-left"
                    } ${c.sortable ? "cursor-pointer hover:text-foreground" : ""}`}
                  >
                    {c.label}
                    {ordem.chave === c.key && <span className="ml-1">{ordem.dir === "asc" ? "▲" : "▼"}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ordenadas.length === 0 && (
                <tr>
                  <td colSpan={COLUNAS.length} className="p-10 text-center text-muted-foreground">
                    Nenhuma transação encontrada.
                  </td>
                </tr>
              )}
              {ordenadas.map((tx, i) => (
                <tr
                  key={tx.id}
                  className={`group border-b border-border/70 hover:bg-primary/5 transition-colors ${
                    i % 2 === 1 ? "bg-muted/30" : ""
                  }`}
                >
                  <td className="px-3 py-2 border-r border-border/70 whitespace-nowrap text-muted-foreground">{fmtData(tx.data)}</td>
                  <td className="px-3 py-2 border-r border-border/70 font-medium text-foreground max-w-[280px] truncate">{tx.descricao}</td>
                  <td className="px-3 py-2 border-r border-border/70 whitespace-nowrap">
                    <span className="mr-1.5">{categoriaEmoji[tx.categoria] ?? "📦"}</span>{tx.categoria}
                  </td>
                  <td className="px-3 py-2 border-r border-border/70 whitespace-nowrap text-muted-foreground">{tx.conta}</td>
                  <td className="px-3 py-2 border-r border-border/70 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                      tx.tipo === "receita" ? "text-emerald-600 dark:text-emerald-400" :
                      tx.tipo === "despesa" ? "text-red-500 dark:text-red-400" : "text-primary"
                    }`}>
                      {tx.tipo === "receita" ? <ArrowUpRight className="h-3.5 w-3.5" /> :
                       tx.tipo === "despesa" ? <ArrowDownLeft className="h-3.5 w-3.5" /> :
                       <ArrowLeftRight className="h-3.5 w-3.5" />}
                      {tx.tipo === "receita" ? "Receita" : tx.tipo === "despesa" ? "Despesa" : "Transferência"}
                    </span>
                  </td>
                  <td className="px-3 py-2 border-r border-border/70 whitespace-nowrap">
                    <Badge variant="outline" className="text-[10px] font-normal">
                      {tx.status === "pendente" ? "Pendente" : "Confirmada"}
                    </Badge>
                  </td>
                  <td className={`px-3 py-2 border-r border-border/70 text-right whitespace-nowrap font-semibold ${
                    tx.tipo === "receita" ? "text-emerald-600 dark:text-emerald-400" :
                    tx.tipo === "despesa" ? "text-red-500 dark:text-red-400" : "text-foreground"
                  }`}>
                    {tx.tipo === "receita" ? "+" : tx.tipo === "despesa" ? "−" : ""}R$ {fmtVal(tx.valor)}
                  </td>
                  <td className="px-2 py-2 w-[72px]">
                    <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex gap-1 justify-end">
                      <button onClick={() => abrirEditar(tx)} title="Editar"
                        className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10">
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button onClick={() => setDeletandoId(tx.id)} title="Excluir"
                        className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            {ordenadas.length > 0 && (
              <tfoot className="sticky bottom-0 bg-muted text-xs font-semibold">
                <tr>
                  <td colSpan={6} className="px-3 py-2.5 border-t border-border text-right text-muted-foreground uppercase tracking-wider">
                    Saldo ({ordenadas.length} linhas)
                  </td>
                  <td className="px-3 py-2.5 border-t border-border text-right whitespace-nowrap">
                    R$ {fmtVal(saldoFiltrado)}
                  </td>
                  <td className="border-t border-border" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Dialog Nova/Editar Movimentação */}
      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar Movimentação" : "Nova Movimentação"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="mov-descricao">Descrição *</Label>
              <Input id="mov-descricao" placeholder="Ex: Salário" value={form.descricao} onChange={e => setF("descricao", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo</Label>
              <Select value={form.tipo} onValueChange={v => setF("tipo", v as TipoTx)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="receita">Receita</SelectItem>
                  <SelectItem value="despesa">Despesa</SelectItem>
                  <SelectItem value="transferencia">Transferência</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select value={form.categoria} onValueChange={v => setF("categoria", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Conta</Label>
              <Select value={form.conta} onValueChange={v => setF("conta", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CONTAS_LIST.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mov-valor">Valor (R$)</Label>
              <Input id="mov-valor" type="number" min={0} step={0.01} placeholder="0,00"
                value={form.valor || ""} onChange={e => setF("valor", parseFloat(e.target.value) || 0)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mov-data">Data</Label>
              <Input id="mov-data" type="date" value={form.data} onChange={e => setF("data", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setF("status", v as "confirmada" | "pendente")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="confirmada">Confirmada</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogAberto(false)}>Cancelar</Button>
            <Button onClick={salvar} className="bg-primary text-white hover:bg-primary/90">
              {editando ? "Salvar" : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog excluir */}
      <AlertDialog open={!!deletandoId} onOpenChange={v => !v && setDeletandoId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir movimentação?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Banner importar */}
      <div
        onClick={() => navigate("/importar-extrato")}
        className="neon-card rounded-xl p-4 flex items-center gap-4 cursor-pointer hover:border-primary/50 transition-all group"
      >
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
          <Upload className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">Importar extrato bancário ou fatura</p>
          <p className="text-xs text-muted-foreground">PDF, CSV, Excel, OFX — categorização automática</p>
        </div>
        <ChevronDown className="h-4 w-4 text-muted-foreground rotate-[-90deg] shrink-0 group-hover:text-primary transition-colors" />
      </div>
    </div>
  );
}
