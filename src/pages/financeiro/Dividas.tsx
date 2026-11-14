import { useRegistros } from "@/hooks/useRegistros";
import { useState } from "react";
import { fmt } from "@/lib/format";
import { Plus } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { Button } from "@/components/ui/button";
import type { Divida, TipoDivida } from "./dividas/types";
import { diasParaVencer, falhou, residual } from "./dividas/utils";
import { FiltrosDividas } from "./dividas/components/FiltrosDividas";
import { DividasTabela } from "./dividas/components/DividasTabela";
import { DividasCartoes } from "./dividas/components/DividasCartoes";
import { RodapeTotais } from "./dividas/components/RodapeTotais";
import { DividaDialog } from "./dividas/dialogs/DividaDialog";
import { ExcluirDividaDialog } from "./dividas/dialogs/ExcluirDividaDialog";

export default function Dividas() {
  const { itens: dividas, atualizar, remover } = useRegistros<Divida>("divida");
  const [filtro, setFiltro] = useState<"todas" | TipoDivida>("todas");
  const [mostrarPagas, setMostrarPagas] = useState(false);

  /* modais */
  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<Divida | null>(null);
  const [deletandoId, setDeletandoId] = useState<string | null>(null);

  /* ── filtragem ─────────────────────────────────────────────────────────── */
  const filtradas = dividas.filter(d => {
    if (!mostrarPagas && d.pago) return false;
    if (filtro !== "todas" && d.tipo !== filtro) return false;
    return true;
  });

  /* ── KPIs ──────────────────────────────────────────────────────────────── */
  const ativas = dividas.filter(d => !d.pago);
  const totalMensal = ativas.reduce((s, d) => s + d.parcela, 0);
  const totalResidual = ativas.reduce((s, d) => s + residual(d), 0);
  const urgente = [...ativas].sort((a, b) => diasParaVencer(a.diaVencimento) - diasParaVencer(b.diaVencimento))[0];

  /* ── ações ─────────────────────────────────────────────────────────────── */
  function abrirAdicionar() {
    setEditando(null);
    setDialogAberto(true);
  }

  function abrirEditar(d: Divida) {
    setEditando(d);
    setDialogAberto(true);
  }

  function confirmarDelete() {
    if (!deletandoId) return;
    remover.mutate(deletandoId, { onSuccess: () => setDeletandoId(null), onError: falhou("excluir") });
  }

  function togglePago(id: string) {
    const d = dividas.find(x => x.id === id);
    if (d) atualizar.mutate({ ...d, pago: !d.pago }, { onError: falhou("atualizar") });
  }

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Dívidas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {ativas.length} compromisso{ativas.length !== 1 ? "s" : ""} ativo{ativas.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          onClick={abrirAdicionar}
          className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 font-semibold shadow-lg shadow-primary/20 shrink-0"
        >
          <Plus className="h-4 w-4" /> Nova Dívida
        </Button>
      </div>

      {/* Hero KPI */}
      <HeroCard
        variant="red-rose"
        label="Total mensal em dívidas"
        value={fmt(totalMensal)}
        badges={[
          `${ativas.length} compromisso${ativas.length !== 1 ? "s" : ""} ativo${ativas.length !== 1 ? "s" : ""}`,
          `Saldo devedor: ${fmt(totalResidual)}`,
          urgente
            ? `Próx. vencimento: dia ${urgente.diaVencimento} — ${urgente.descricao}`
            : "Sem vencimentos urgentes",
        ]}
      />

      <FiltrosDividas
        filtro={filtro}
        onFiltro={setFiltro}
        mostrarPagas={mostrarPagas}
        onTogglePagas={() => setMostrarPagas(v => !v)}
      />

      {/* Tabela (md+) / cartões (abaixo de md) */}
      <div className="neon-card rounded-xl overflow-hidden">
        <div className="hidden md:block">
          <DividasTabela dividas={filtradas} onTogglePago={togglePago} onEditar={abrirEditar} onExcluir={setDeletandoId} />
        </div>
        <div className="md:hidden">
          <DividasCartoes dividas={filtradas} onTogglePago={togglePago} onEditar={abrirEditar} onExcluir={setDeletandoId} />
        </div>
        <RodapeTotais dividas={filtradas} />
      </div>

      <DividaDialog open={dialogAberto} onOpenChange={setDialogAberto} editando={editando} />

      <ExcluirDividaDialog
        aberto={!!deletandoId}
        onCancelar={() => setDeletandoId(null)}
        onConfirmar={confirmarDelete}
        excluindo={remover.isPending}
      />
    </div>
  );
}
