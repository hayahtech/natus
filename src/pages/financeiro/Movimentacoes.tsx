import { useState } from "react";
import { Plus, Upload, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Search, ChevronDown, Pencil, Trash2 } from "lucide-react";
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
import { toast } from "@/hooks/use-toast";
import { useTransacoes, useCreateTransacao, useUpdateTransacao, useDeleteTransacao } from "@/hooks/useTransacoes";
import { useContas } from "@/hooks/useContas";
import { useFiltroPessoa, usePessoas } from "@/hooks/usePessoas";
import { CampoPessoa } from "@/components/Pessoa";
import { capitalizarPrimeira } from "@/lib/format";
import { lerCentavosOuZero, centavosParaCampo } from "@/lib/dinheiro";
import { filtrarPorPessoa } from "@/lib/pessoa";
import { anoMes, hojeLocal } from "@/lib/painel";
import type { Transacao, TipoTx } from "@/types/financeiro";

const categoriaEmoji: Record<string, string> = {
  Salário: "💼", Freelance: "💻", Investimentos: "📈",
  Alimentação: "🍔", Moradia: "🏠", Transporte: "🚗",
  Saúde: "🏥", Lazer: "🎬", Educação: "📚",
  Assinaturas: "📱", Roupas: "👕", Outros: "📦",
  Transferência: "↔️",
};


const TIPOS: { key: TipoTx | "todas"; label: string }[] = [
  { key: "todas",        label: "Todas"         },
  { key: "receita",      label: "Receitas"      },
  { key: "despesa",      label: "Despesas"      },
  { key: "transferencia",label: "Transferências"},
];

/** Recebe centavos. */
function fmtVal(v: number) {
  return (Math.round(v) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtData(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

type ChaveOrdem = "data" | "descricao" | "categoria" | "conta" | "pessoa" | "tipo" | "status" | "valor";
const COLUNAS: { key: string; label: string; sortable: boolean; align?: "right" }[] = [
  { key: "data", label: "Data", sortable: true },
  { key: "descricao", label: "Descrição", sortable: true },
  { key: "categoria", label: "Categoria", sortable: true },
  { key: "conta", label: "Conta", sortable: true },
  { key: "pessoa", label: "De quem", sortable: true },
  { key: "tipo", label: "Tipo", sortable: true },
  { key: "status", label: "Status", sortable: true },
  { key: "valor", label: "Valor", sortable: true, align: "right" },
  { key: "acoes", label: "", sortable: false },
];

const CATEGORIAS = ["Salário","Freelance","Investimentos","Alimentação","Moradia","Transporte","Saúde","Lazer","Educação","Assinaturas","Roupas","Outros","Transferência"];
type FormTx = Omit<Transacao, "id">;

function formVazio(conta: string, pessoaId: string | null): FormTx {
  return { descricao: "", categoria: "Alimentação", conta, tipo: "despesa", valor: 0, data: hojeLocal(), status: "confirmada", pessoaId };
}

function sinalValor(tipo: TipoTx) {
  return tipo === "receita" ? "+" : tipo === "despesa" ? "−" : "";
}
function corValor(tipo: TipoTx) {
  return tipo === "receita" ? "text-success" : tipo === "despesa" ? "text-destructive" : "text-foreground";
}
function rotuloTipo(tipo: TipoTx) {
  return tipo === "receita" ? "Receita" : tipo === "despesa" ? "Despesa" : "Transferência";
}
function IconeTipo({ tipo }: { tipo: TipoTx }) {
  return tipo === "receita" ? <ArrowUpRight className="h-3.5 w-3.5" /> :
    tipo === "despesa" ? <ArrowDownLeft className="h-3.5 w-3.5" /> :
    <ArrowLeftRight className="h-3.5 w-3.5" />;
}

/** Editar/excluir — usado na linha da tabela e no cartão do celular. */
function AcoesTransacao({ tx, onEditar, onExcluir, className }: {
  tx: Transacao; onEditar: (t: Transacao) => void; onExcluir: (id: string) => void; className?: string;
}) {
  return (
    <div className={className}>
      <button onClick={() => onEditar(tx)} title="Editar" aria-label={`Editar ${tx.descricao}`}
        className="w-9 h-9 md:w-6 md:h-6 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10">
        <Pencil className="h-3.5 w-3.5 md:h-3 md:w-3" />
      </button>
      <button onClick={() => onExcluir(tx.id)} title="Excluir" aria-label={`Excluir ${tx.descricao}`}
        className="w-9 h-9 md:w-6 md:h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10">
        <Trash2 className="h-3.5 w-3.5 md:h-3 md:w-3" />
      </button>
    </div>
  );
}

/** Cartão de lançamento (abaixo de md). */
function CartaoTransacao({ tx, pessoa, onEditar, onExcluir }: {
  tx: Transacao; pessoa: string; onEditar: (t: Transacao) => void; onExcluir: (id: string) => void;
}) {
  return (
    <li className="rounded-lg border border-border/70 bg-card p-3 space-y-1.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-foreground break-words">{tx.descricao}</p>
          <p className="text-xs text-muted-foreground">{fmtData(tx.data)}</p>
        </div>
        <p className={`font-semibold whitespace-nowrap font-mono-numbers ${corValor(tx.tipo)}`}>
          {sinalValor(tx.tipo)}R$ {fmtVal(tx.valor)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span><span className="mr-1">{categoriaEmoji[tx.categoria] ?? "📦"}</span>{tx.categoria}</span>
        <span>{tx.conta}</span>
        <span>{pessoa}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 text-xs font-medium ${tx.tipo === "receita" ? "text-success" : tx.tipo === "despesa" ? "text-destructive" : "text-primary"}`}>
            <IconeTipo tipo={tx.tipo} />{rotuloTipo(tx.tipo)}
          </span>
          <Badge variant="outline" className="text-xs font-normal">{tx.status === "pendente" ? "Pendente" : "Confirmada"}</Badge>
        </div>
        <AcoesTransacao tx={tx} onEditar={onEditar} onExcluir={onExcluir} className="flex gap-1 justify-end" />
      </div>
    </li>
  );
}

export default function Movimentacoes() {
  const navigate = useNavigate();
  const { data: todas = [], isLoading, isError } = useTransacoes();
  const { data: contas = [] } = useContas();
  const criar = useCreateTransacao();
  const atualizar = useUpdateTransacao();
  const excluir = useDeleteTransacao();
  const { filtro: filtroPessoa } = useFiltroPessoa();
  const { nomeDe } = usePessoas();
  const nomesContas = contas.filter(c => c.ativa).map(c => c.nome);
  // Pessoa selecionada no topo vira o dono padrão do lançamento novo
  const donoPadrao = filtroPessoa === "todos" || filtroPessoa === "casal" ? null : filtroPessoa;
  const txs = filtrarPorPessoa(todas, filtroPessoa);
  const agora = new Date();
  const MES_ATUAL = anoMes(agora);
  const NOME_MES = agora.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const [filtroTipo, setFiltroTipo] = useState<TipoTx | "todas">("todas");
  const [busca, setBusca] = useState("");
  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<Transacao | null>(null);
  const [form, setForm] = useState<FormTx>(() => formVazio("", null));
  const [valorTxt, setValorTxt] = useState("");
  const [deletandoId, setDeletandoId] = useState<string | null>(null);
  const [ordem, setOrdem] = useState<{ chave: ChaveOrdem; dir: "asc" | "desc" }>({ chave: "data", dir: "desc" });

  const doMes     = txs.filter(t => t.data.startsWith(MES_ATUAL));
  const receitas  = doMes.filter(t => t.tipo === "receita").reduce((s, t) => s + t.valor, 0);
  const despesas  = doMes.filter(t => t.tipo === "despesa").reduce((s, t) => s + t.valor, 0);
  const saldo     = receitas - despesas;

  const filtradas = txs.filter(t => {
    const matchTipo  = filtroTipo === "todas" || t.tipo === filtroTipo;
    const matchBusca = !busca || t.descricao.toLowerCase().includes(busca.toLowerCase()) || t.categoria.toLowerCase().includes(busca.toLowerCase());
    return matchTipo && matchBusca;
  });

  const ordenadas = [...filtradas].sort((a, b) => {
    const k = ordem.chave;
    const cmp = k === "valor" ? a.valor - b.valor
      : k === "pessoa" ? nomeDe(a.pessoaId).localeCompare(nomeDe(b.pessoaId), "pt-BR")
      : String(a[k]).localeCompare(String(b[k]), "pt-BR");
    return ordem.dir === "asc" ? cmp : -cmp;
  });
  const saldoFiltrado = ordenadas.reduce(
    (s, t) => s + (t.tipo === "receita" ? t.valor : t.tipo === "despesa" ? -t.valor : 0), 0);

  function alternarOrdem(chave: ChaveOrdem) {
    setOrdem(o => o.chave === chave ? { chave, dir: o.dir === "asc" ? "desc" : "asc" } : { chave, dir: chave === "valor" || chave === "data" ? "desc" : "asc" });
  }

  function abrirNova() {
    setEditando(null);
    setForm(formVazio(nomesContas[0] ?? "", donoPadrao));
    setValorTxt("");
    setDialogAberto(true);
  }
  function abrirEditar(t: Transacao) {
    setEditando(t);
    const { id: _id, ...rest } = t;
    setForm(rest);
    setValorTxt(centavosParaCampo(rest.valor));
    setDialogAberto(true);
  }
  async function salvar() {
    if (!form.descricao.trim()) {
      toast({ title: "Informe a descrição", variant: "destructive" });
      return;
    }
    if (!form.conta) {
      toast({ title: "Escolha a conta", description: "Cadastre uma conta em Contas se ainda não tiver.", variant: "destructive" });
      return;
    }
    const valorCentavos = lerCentavosOuZero(valorTxt);
    if (!(valorCentavos > 0)) {
      toast({ title: "Informe um valor maior que zero", variant: "destructive" });
      return;
    }
    try {
      if (editando) await atualizar.mutateAsync({ id: editando.id, dados: { ...form, valor: valorCentavos } });
      else await criar.mutateAsync({ ...form, valor: valorCentavos });
      setDialogAberto(false);
    } catch (e) {
      toast({ title: "Não foi possível salvar", description: (e as Error).message, variant: "destructive" });
    }
  }
  async function confirmarDelete() {
    if (!deletandoId) return;
    try {
      await excluir.mutateAsync(deletandoId);
    } catch (e) {
      toast({ title: "Não foi possível excluir", description: (e as Error).message, variant: "destructive" });
    }
    setDeletandoId(null);
  }
  function setF<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm(prev => ({ ...prev, [k]: v }));
  }

  return (
    <div className="space-y-5 animate-fade-in font-relatorio">

      {/* Header + CTAs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Movimentações</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{capitalizarPrimeira(NOME_MES)} · {doMes.length} transações no mês</p>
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
            Importar extrato
          </Button>

          {/* Nova Movimentação — CTA principal */}
          <Button
            size="sm"
            onClick={abrirNova}
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 font-semibold shadow-lg shadow-primary/20"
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
          `${doMes.length} transações`,
        ]}
      />

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            aria-label="Buscar movimentações" placeholder="Buscar descrição ou categoria…"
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

      {/* Cartões (celular) */}
      <div className="md:hidden space-y-2">
        {ordenadas.length === 0 ? (
          <p className="neon-card rounded-xl p-8 text-center text-muted-foreground">
            {isLoading ? "Carregando…" : isError ? "Não foi possível carregar as movimentações." : todas.length === 0 ? "Nenhuma movimentação ainda. Clique em \"Nova Movimentação\"." : "Nenhuma transação encontrada."}
          </p>
        ) : (
          <>
            <ul className="space-y-2">
              {ordenadas.map(tx => (
                <CartaoTransacao key={tx.id} tx={tx} pessoa={nomeDe(tx.pessoaId)} onEditar={abrirEditar} onExcluir={setDeletandoId} />
              ))}
            </ul>
            <p className="flex justify-between rounded-lg bg-muted px-3 py-2.5 text-xs font-semibold">
              <span className="uppercase tracking-wider text-muted-foreground">Saldo ({ordenadas.length} linhas)</span>
              <span className="font-mono-numbers">R$ {fmtVal(saldoFiltrado)}</span>
            </p>
          </>
        )}
      </div>

      {/* Tabela estilo planilha */}
      <div className="neon-card rounded-xl overflow-hidden hidden md:block">
        <div className="overflow-auto max-h-[60vh]">
          <table className="w-full border-collapse text-sm tabular-nums">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr className="text-xs uppercase tracking-wider text-muted-foreground">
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
                    {isLoading ? "Carregando…" : isError ? "Não foi possível carregar as movimentações." : todas.length === 0 ? "Nenhuma movimentação ainda. Clique em \"Nova Movimentação\"." : "Nenhuma transação encontrada."}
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
                  <td className="px-3 py-2 border-r border-border/70 whitespace-nowrap text-muted-foreground">{nomeDe(tx.pessoaId)}</td>
                  <td className="px-3 py-2 border-r border-border/70 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                      tx.tipo === "receita" ? "text-success" :
                      tx.tipo === "despesa" ? "text-destructive" : "text-primary"
                    }`}>
                      <IconeTipo tipo={tx.tipo} />
                      {rotuloTipo(tx.tipo)}
                    </span>
                  </td>
                  <td className="px-3 py-2 border-r border-border/70 whitespace-nowrap">
                    <Badge variant="outline" className="text-xs font-normal">
                      {tx.status === "pendente" ? "Pendente" : "Confirmada"}
                    </Badge>
                  </td>
                  <td className={`px-3 py-2 border-r border-border/70 text-right whitespace-nowrap font-semibold ${corValor(tx.tipo)}`}>
                    {sinalValor(tx.tipo)}R$ {fmtVal(tx.valor)}
                  </td>
                  <td className="px-2 py-2 w-[72px]">
                    <AcoesTransacao tx={tx} onEditar={abrirEditar} onExcluir={setDeletandoId}
                      className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex gap-1 justify-end" />
                  </td>
                </tr>
              ))}
            </tbody>
            {ordenadas.length > 0 && (
              <tfoot className="sticky bottom-0 bg-muted text-xs font-semibold">
                <tr>
                  <td colSpan={7} className="px-3 py-2.5 border-t border-border text-right text-muted-foreground uppercase tracking-wider">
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
                  {nomesContas.length === 0 && <SelectItem value="__sem" disabled>Cadastre uma conta em Contas</SelectItem>}
                  {nomesContas.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mov-valor">Valor (R$)</Label>
              <Input id="mov-valor" type="text" inputMode="decimal" placeholder="0,00"
                value={valorTxt} onChange={e => setValorTxt(e.target.value)} />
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
            <div className="col-span-2">
              <CampoPessoa id="mov-pessoa" value={form.pessoaId} onChange={v => setF("pessoaId", v)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogAberto(false)}>Cancelar</Button>
            <Button onClick={salvar} className="bg-primary text-primary-foreground hover:bg-primary/90">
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
          <p className="text-xs text-muted-foreground">OFX ou CSV — categorização pelas suas regras</p>
        </div>
        <ChevronDown className="h-4 w-4 text-muted-foreground rotate-[-90deg] shrink-0 group-hover:text-primary transition-colors" />
      </div>
    </div>
  );
}
