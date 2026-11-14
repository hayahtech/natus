import { useState } from "react";
import { fmt } from "@/lib/format";
import { useProfile } from "@/contexts/ProfileContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShieldCheck, Search, Siren } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { useProtecao } from "./protecao/hooks/useProtecao";
import { AlertasVencimento } from "./protecao/components/AlertasVencimento";
import { GarantiasTab } from "./protecao/components/GarantiasTab";
import { SegurosTab } from "./protecao/components/SegurosTab";
import { DocumentosTab } from "./protecao/components/DocumentosTab";
import { GarantiaDialog } from "./protecao/dialogs/GarantiaDialog";
import { SeguroDialog } from "./protecao/dialogs/SeguroDialog";
import { DocumentoDialog } from "./protecao/dialogs/DocumentoDialog";
import { EmergenciaDialog } from "./protecao/dialogs/EmergenciaDialog";

export default function ProtecaoGarantias() {
  const { isEmpresarial } = useProfile();
  const p = useProtecao();
  const [showAddWarranty, setShowAddWarranty] = useState(false);
  const [showAddInsurance, setShowAddInsurance] = useState(false);
  const [showAddDocument, setShowAddDocument] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <ShieldCheck className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold text-foreground">Proteção & Garantias</h2>
        <p className="text-muted-foreground text-center max-w-md">Disponível apenas no perfil Pessoal. Alterne seu perfil para acessar.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Proteção & Garantias</h1>
          <p className="text-muted-foreground">Seguros, garantias e documentos importantes</p>
        </div>
        <Button variant="destructive" onClick={() => setShowEmergency(true)} className="gap-2">
          <Siren className="h-4 w-4" /> Modo Emergência
        </Button>
      </div>

      <HeroCard
        variant="slate-zinc"
        label="Cobertura total de seguros"
        value={fmt(p.totalCoverage)}
        badges={[
          `${p.insurance.length} apólice${p.insurance.length !== 1 ? "s" : ""} ativa${p.insurance.length !== 1 ? "s" : ""}`,
          `Prêmio mensal: ${fmt(p.totalMonthlyInsurance)}`,
          p.missingInsurance.length > 0 ? `⚠️ Faltam: ${p.missingInsurance.join(", ")}` : "Cobertura completa",
        ]}
      />

      <AlertasVencimento alertas={p.expiringAlerts} />

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar garantias, seguros ou documentos..." value={p.searchTerm} onChange={e => p.setSearchTerm(e.target.value)} className="pl-10" />
      </div>

      <Tabs defaultValue="garantias" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="garantias" className="text-xs sm:text-sm">🛡️ <span className="hidden xs:inline">Garantias</span><span className="xs:hidden">Gar.</span></TabsTrigger>
          <TabsTrigger value="seguros" className="text-xs sm:text-sm">❤️ <span className="hidden xs:inline">Seguros</span><span className="xs:hidden">Seg.</span></TabsTrigger>
          <TabsTrigger value="documentos" className="text-xs sm:text-sm">📄 <span className="hidden xs:inline">Documentos</span><span className="xs:hidden">Doc.</span></TabsTrigger>
        </TabsList>

        <TabsContent value="garantias" className="space-y-4">
          <GarantiasTab
            warranties={p.warranties}
            filtered={p.filteredWarranties}
            filter={p.warrantyFilter}
            onFilterChange={p.setWarrantyFilter}
            onAdd={() => setShowAddWarranty(true)}
          />
        </TabsContent>

        <TabsContent value="seguros" className="space-y-4">
          <SegurosTab
            insurance={p.insurance}
            totalMonthly={p.totalMonthlyInsurance}
            totalCoverage={p.totalCoverage}
            missing={p.missingInsurance}
            onAdd={() => setShowAddInsurance(true)}
          />
        </TabsContent>

        <TabsContent value="documentos" className="space-y-4">
          <DocumentosTab
            filtered={p.filteredDocs}
            filter={p.docFilter}
            onFilterChange={p.setDocFilter}
            onAdd={() => setShowAddDocument(true)}
          />
        </TabsContent>
      </Tabs>

      <GarantiaDialog open={showAddWarranty} onOpenChange={setShowAddWarranty} />
      <SeguroDialog open={showAddInsurance} onOpenChange={setShowAddInsurance} />
      <DocumentoDialog open={showAddDocument} onOpenChange={setShowAddDocument} />
      <EmergenciaDialog open={showEmergency} onOpenChange={setShowEmergency} insurance={p.insurance} documents={p.documents} />
    </div>
  );
}
