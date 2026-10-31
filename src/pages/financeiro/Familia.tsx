import { Plus, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProfile } from "@/contexts/ProfileContext";
import { DashboardTab } from "./familia/components/DashboardTab";
import { DivisaoTab } from "./familia/components/DivisaoTab";
import { MesadaTab } from "./familia/components/MesadaTab";
import { EventosTab } from "./familia/components/EventosTab";
import { AddMemberDialog } from "./familia/dialogs/AddMemberDialog";
import { AddAllowanceExpenseDialog } from "./familia/dialogs/AddAllowanceExpenseDialog";
import { AddEventDialog } from "./familia/dialogs/AddEventDialog";
import { useSplitCalculation } from "./familia/hooks/useSplitCalculation";
import { useRegistros } from "@/hooks/useRegistros";
import {
  DEFAULT_SPLIT_RULES,
  type ActualSpending,
  type AllowanceConfig,
  type AllowanceExpense,
  type FamilyEvent,
  type FamilyMember,
  type SplitMethod,
} from "./familia/types";

// Ainda não há registro de "quem pagou" cada despesa; a aba Divisão fica vazia até existir
const SEM_GASTOS_POR_PESSOA: ActualSpending[] = [];

export default function Familia() {
  const { isEmpresarial } = useProfile();

  const membros = useRegistros<FamilyMember>("familia_membro");
  const mesadas = useRegistros<AllowanceConfig & { id: string }>("familia_mesada");
  const gastosMesada = useRegistros<AllowanceExpense>("familia_gasto_mesada");
  const eventos = useRegistros<FamilyEvent>("familia_evento");
  const members = membros.itens;
  const allowances = mesadas.itens;
  const allowanceExpenses = gastosMesada.itens;
  const events = eventos.itens;
  const splitRules = DEFAULT_SPLIT_RULES;

  const salvarMembro = async (m: Omit<FamilyMember, "id">, mesada: number) => {
    const id = await membros.criar.mutateAsync(m);
    if (mesada > 0) {
      await mesadas.criar.mutateAsync({ memberId: id, amount: mesada, payDay: 5, sourceAccountId: "", savingsPercent: 0 });
    }
  };
  const [splitMethod, setSplitMethod] = useState<SplitMethod>("proporcional");

  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddEvent, setShowAddEvent] = useState(false);

  const earners = useMemo(() => members.filter((m) => m.monthlyIncome > 0), [members]);
  const children = useMemo(() => members.filter((m) => m.relation === "filho"), [members]);
  const totalIncome = useMemo(() => members.reduce((s, m) => s + m.monthlyIncome, 0), [members]);
  const totalSpent = useMemo(() => members.reduce((s, m) => s + m.monthlySpent, 0), [members]);

  const splitCalc = useSplitCalculation(earners, SEM_GASTOS_POR_PESSOA, splitRules, splitMethod);

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Users className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold text-foreground">Família</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Disponível apenas no perfil Pessoal. Alterne seu perfil para acessar.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Família</h1>
          <p className="text-muted-foreground capitalize">Gestão financeira familiar • {new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</p>
        </div>
        <Button onClick={() => setShowAddMember(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Adicionar membro
        </Button>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-1">
          <TabsTrigger value="dashboard" className="text-xs sm:text-sm">
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="divisao" className="text-xs sm:text-sm">
            Divisão
          </TabsTrigger>
          <TabsTrigger value="mesada" className="text-xs sm:text-sm">
            Mesada
          </TabsTrigger>
          <TabsTrigger value="eventos" className="text-xs sm:text-sm">
            Eventos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <DashboardTab
            members={members}
            earners={earners}
            children={children}
            totalIncome={totalIncome}
            totalSpent={totalSpent}
          />
        </TabsContent>

        <TabsContent value="divisao">
          <DivisaoTab
            splitCalc={splitCalc}
            splitMethod={splitMethod}
            onSplitMethodChange={setSplitMethod}
            hasEnoughEarners={earners.length >= 2}
          />
        </TabsContent>

        <TabsContent value="mesada">
          <MesadaTab
            children={children}
            allowances={allowances}
            expenses={allowanceExpenses}
            onAddExpense={() => setShowAddExpense(true)}
          />
        </TabsContent>

        <TabsContent value="eventos">
          <EventosTab events={events} onAddEvent={() => setShowAddEvent(true)} />
        </TabsContent>
      </Tabs>

      <AddMemberDialog open={showAddMember} onOpenChange={setShowAddMember} onSave={salvarMembro} />
      <AddAllowanceExpenseDialog
        open={showAddExpense}
        onOpenChange={setShowAddExpense}
        children={children}
        defaultChildId={children[0]?.id}
        onSave={async (g) => { await gastosMesada.criar.mutateAsync(g); }}
      />
      <AddEventDialog
        open={showAddEvent}
        onOpenChange={setShowAddEvent}
        onSave={async (ev) => { await eventos.criar.mutateAsync(ev); }}
      />
    </div>
  );
}
