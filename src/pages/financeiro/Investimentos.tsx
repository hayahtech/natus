import { BarChart3, Plus } from "lucide-react";
import { useFiltroPessoa } from "@/hooks/usePessoas";
import { filtrarPorPessoa } from "@/lib/pessoa";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { useRegistros } from "@/hooks/useRegistros";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HeroCard } from "@/components/HeroCard";
import { useProfile } from "@/contexts/ProfileContext";
import { fmt } from "@/lib/format";
import { CarteiraTab } from "./investimentos/components/CarteiraTab";
import { DiversificacaoTab } from "./investimentos/components/DiversificacaoTab";
import { LiquidezTab } from "./investimentos/components/LiquidezTab";
import { RentabilidadeTab } from "./investimentos/components/RentabilidadeTab";
import { InvestmentDetailDialog } from "./investimentos/dialogs/InvestmentDetailDialog";
import { NewInvestmentDialog } from "./investimentos/dialogs/NewInvestmentDialog";
import { useInvestmentMetrics } from "./investimentos/hooks/useInvestmentMetrics";
import { DEFAULT_TARGET_ALLOCATION, fmtPct, type Investment } from "./investimentos/types";

export default function Investimentos() {
  const { isEmpresarial } = useProfile();
  const { itens: todosInvestimentos, criar, isLoading } = useRegistros<Investment>("investimento");
  const { filtro: filtroPessoa } = useFiltroPessoa();
  const investments = filtrarPorPessoa(todosInvestimentos, filtroPessoa);
  const [showForm, setShowForm] = useState(false);
  const [selectedInv, setSelectedInv] = useState<Investment | null>(null);
  const [filterClass, setFilterClass] = useState("all");
  const [activeTab, setActiveTab] = useState("carteira");

  const metrics = useInvestmentMetrics(investments);

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <BarChart3 className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold text-foreground">Investimentos</h2>
        <p className="text-muted-foreground text-center max-w-md">Disponível apenas no perfil Pessoal.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Investimentos</h1>
          <p className="text-muted-foreground">Carteira pessoal de investimentos</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Novo Investimento
        </Button>
      </div>

      <HeroCard
        variant="green-emerald"
        label="Patrimônio investido"
        value={fmt(metrics.totalCurrent)}
        badges={[
          `${investments.length} investimento${investments.length !== 1 ? "s" : ""}`,
          `Total aplicado: ${fmt(metrics.totalApplied)}`,
          `Retorno total: ${fmt(metrics.totalReturn)} (${fmtPct(metrics.totalReturnPct)})`,
        ]}
      />

      {isLoading && <p className="text-sm text-muted-foreground">Carregando investimentos…</p>}
      {!isLoading && investments.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum investimento cadastrado. Clique em "Novo Investimento" para começar.</p>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="carteira">Carteira</TabsTrigger>
          <TabsTrigger value="diversificacao">Diversificação</TabsTrigger>
          <TabsTrigger value="liquidez">Liquidez</TabsTrigger>
          <TabsTrigger value="rentabilidade">Rentabilidade</TabsTrigger>
        </TabsList>

        <TabsContent value="carteira">
          <CarteiraTab
            investments={investments}
            compositionData={metrics.compositionData}
            filterClass={filterClass}
            onFilterClassChange={setFilterClass}
            onSelectInvestment={setSelectedInv}
          />
        </TabsContent>

        <TabsContent value="diversificacao">
          <DiversificacaoTab
            compositionData={metrics.compositionData}
            targetAllocation={DEFAULT_TARGET_ALLOCATION}
          />
        </TabsContent>

        <TabsContent value="liquidez">
          <LiquidezTab
            investments={investments}
            totalCurrent={metrics.totalCurrent}
            liquidDaily={metrics.liquidDaily}
            liquid30={metrics.liquid30}
            liquidYear={metrics.liquidYear}
          />
        </TabsContent>

        <TabsContent value="rentabilidade">
          <RentabilidadeTab
            ranked={metrics.ranked}
            totalCurrent={metrics.totalCurrent}
            monthlyAporte={metrics.monthlyAporte}
          />
        </TabsContent>
      </Tabs>

      <InvestmentDetailDialog investment={selectedInv} onClose={() => setSelectedInv(null)} />
      <NewInvestmentDialog
        open={showForm}
        onOpenChange={setShowForm}
        onCreate={(inv) =>
          criar.mutate(inv, {
            onError: (e) => toast({ title: "Não foi possível salvar o investimento", description: e.message, variant: "destructive" }),
          })
        }
      />
    </div>
  );
}
