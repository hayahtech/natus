import { useState } from "react";
import { fmt } from "@/lib/format";
import { useProfile } from "@/contexts/ProfileContext";
import { HeroCard } from "@/components/HeroCard";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Plus, Target } from "lucide-react";
import type { MetaFinanceira } from "@/data/metas-config";
import { useMetasView } from "./metas/hooks/useMetasView";
import { ReservaEmergencia } from "./metas/components/ReservaEmergencia";
import { CartaoMeta } from "./metas/components/CartaoMeta";
import { MetaConcluida } from "./metas/components/MetaConcluida";
import { DetalheMeta } from "./metas/components/DetalheMeta";
import { NovaMetaDialog } from "./metas/dialogs/NovaMetaDialog";
import { AporteDialog } from "./metas/dialogs/AporteDialog";

export default function MetasFinanceiras() {
  const { isEmpresarial } = useProfile();
  const { metas, isLoading, averageMonthlyExpenses } = useMetasView();
  const [showForm, setShowForm] = useState(false);
  const [selectedMeta, setSelectedMeta] = useState<MetaFinanceira | null>(null);
  const [showAporteModal, setShowAporteModal] = useState(false);
  const [aporteMetaId, setAporteMetaId] = useState<string | null>(null);

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Target className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold text-foreground">Metas Financeiras</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Este módulo está disponível apenas no perfil Pessoal. Alterne seu perfil para acessar suas metas financeiras pessoais.
        </p>
      </div>
    );
  }

  const abrirAporte = (metaId: string) => { setAporteMetaId(metaId); setShowAporteModal(true); };

  const activeMetas = metas.filter(m => !m.completed_at);
  const completedMetas = metas.filter(m => m.completed_at);
  const totalToSave = activeMetas.reduce((s, m) => s + (m.target_amount - m.current_amount), 0);
  const currentMonth = format(new Date(), "yyyy-MM");
  const savedThisMonth = metas.reduce((s, m) => s + m.aportes.filter(a => a.date.startsWith(currentMonth)).reduce((ss, a) => ss + a.amount, 0), 0);

  // Emergency reserve
  const emergencyMeta = metas.find(m => m.category === "Reserva de emergência" && !m.completed_at);
  const idealReserve = averageMonthlyExpenses * 6;
  const reserveMonths = emergencyMeta && averageMonthlyExpenses > 0 ? Math.floor(emergencyMeta.current_amount / averageMonthlyExpenses) : 0;

  const aporteDialog = (
    <AporteDialog open={showAporteModal} onOpenChange={setShowAporteModal} meta={metas.find(m => m.id === aporteMetaId)} />
  );

  // ─── DETAIL VIEW ───
  if (selectedMeta) {
    const meta = metas.find(m => m.id === selectedMeta.id) || selectedMeta;
    return (
      <>
        <DetalheMeta meta={meta} onVoltar={() => setSelectedMeta(null)} onAporte={abrirAporte} />
        {aporteDialog}
      </>
    );
  }

  // ─── MAIN DASHBOARD ───
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Metas Financeiras</h1>
          <p className="text-muted-foreground">Planeje e acompanhe seus objetivos pessoais</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2"><Plus className="h-4 w-4" /> Nova Meta</Button>
      </div>

      <ReservaEmergencia
        emergencyMeta={emergencyMeta}
        averageMonthlyExpenses={averageMonthlyExpenses}
        idealReserve={idealReserve}
        reserveMonths={reserveMonths}
      />

      {/* Hero */}
      <HeroCard
        variant="emerald-teal"
        label="Total a economizar"
        value={fmt(totalToSave)}
        badges={[
          `${activeMetas.length} meta${activeMetas.length !== 1 ? "s" : ""} ativa${activeMetas.length !== 1 ? "s" : ""}`,
          `Guardado este mês: ${fmt(savedThisMonth)}`,
          completedMetas.length > 0 ? `${completedMetas.length} meta${completedMetas.length !== 1 ? "s" : ""} concluída${completedMetas.length !== 1 ? "s" : ""}` : "Nenhuma meta concluída",
        ]}
      />

      {/* Active goals */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-3">Metas Ativas</h2>
        {isLoading && <p className="text-sm text-muted-foreground">Carregando metas…</p>}
        {!isLoading && activeMetas.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma meta ainda. Clique em "Nova Meta" para criar a primeira.</p>
        )}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeMetas.map(meta => (
            <CartaoMeta key={meta.id} meta={meta} onAporte={abrirAporte} onDetalhes={setSelectedMeta} />
          ))}
        </div>
      </div>

      {/* Completed goals */}
      {completedMetas.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-3">Metas Concluídas 🎉</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedMetas.map(meta => <MetaConcluida key={meta.id} meta={meta} />)}
          </div>
        </div>
      )}

      <NovaMetaDialog open={showForm} onOpenChange={setShowForm} />
      {aporteDialog}
    </div>
  );
}
