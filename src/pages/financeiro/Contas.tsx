import { useState } from "react";
import { Plus, Upload, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useFiltroPessoa } from "@/hooks/usePessoas";
import { filtrarPorPessoa } from "@/lib/pessoa";
import { useContas } from "@/hooks/useContas";
import type { Conta, TipoConta } from "@/types/financeiro";
import { tipoLabel } from "./contas/utils";
import { ResumoContas } from "./contas/components/ResumoContas";
import { CartaoConta } from "./contas/components/CartaoConta";
import { ContaDialog } from "./contas/dialogs/ContaDialog";
import { ExcluirContaDialog } from "./contas/dialogs/ExcluirContaDialog";

export default function Contas() {
  const navigate = useNavigate();
  const { data: todasContas = [], isLoading } = useContas();
  const { filtro: filtroPessoa } = useFiltroPessoa();
  const contas = filtrarPorPessoa(todasContas, filtroPessoa);

  const [mostrarSaldo, setMostrarSaldo] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState<TipoConta | "todas">("todas");
  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<Conta | null>(null);
  const [deletandoId, setDeletandoId] = useState<string | null>(null);

  function abrirAdicionar() {
    setEditando(null);
    setDialogAberto(true);
  }

  function abrirEditar(c: Conta) {
    setEditando(c);
    setDialogAberto(true);
  }

  const filtradas = contas.filter(c => filtroTipo === "todas" || c.tipo === filtroTipo);
  const ativas = contas.filter(c => c.ativa);
  const totalAtivo   = ativas.reduce((s, c) => s + c.saldo, 0);
  const totalInvest  = ativas.filter(c => c.tipo === "investimento").reduce((s, c) => s + c.saldo, 0);
  const totalLiquido = ativas.filter(c => c.tipo !== "investimento").reduce((s, c) => s + c.saldo, 0);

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
        <div className="flex gap-2 flex-wrap">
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
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 font-semibold shadow-lg shadow-primary/20"
          >
            <Plus className="h-4 w-4" />
            Adicionar Conta
          </Button>
        </div>
      </div>

      {/* Hero: Patrimônio consolidado */}
      <ResumoContas
        mostrarSaldo={mostrarSaldo}
        onAlternarSaldo={() => setMostrarSaldo(v => !v)}
        totalAtivo={totalAtivo}
        totalLiquido={totalLiquido}
        totalInvest={totalInvest}
        qtdAtivas={ativas.length}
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
        {filtradas.map(conta => (
          <CartaoConta
            key={conta.id}
            conta={conta}
            mostrarSaldo={mostrarSaldo}
            onEditar={abrirEditar}
            onExcluir={setDeletandoId}
          />
        ))}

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
        <p className="text-xs text-muted-foreground text-center">
          {contas.filter(c => !c.ativa).length} conta(s) inativa(s) ocultada(s) do saldo total.
        </p>
      )}

      <ContaDialog open={dialogAberto} onOpenChange={setDialogAberto} editando={editando} />
      <ExcluirContaDialog contaId={deletandoId} onClose={() => setDeletandoId(null)} />
    </div>
  );
}
