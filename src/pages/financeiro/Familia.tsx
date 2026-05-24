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
import {
  mockAllowanceExpenses,
  mockAllowances,
  mockActualSpending,
  mockEvents,
  mockMembers,
  mockSplitRules,
} from "./familia/data/mock";
import { useSplitCalculation } from "./familia/hooks/useSplitCalculation";
import type { SplitMethod } from "./familia/types";

export default function Familia() {
  const { isEmpresarial } = useProfile();

  const [members] = useState(mockMembers);
  const [allowances] = useState(mockAllowances);
  const [allowanceExpenses] = useState(mockAllowanceExpenses);
  const [events] = useState(mockEvents);
  const [splitRules] = useState(mockSplitRules);
  const [splitMethod, setSplitMethod] = useState<SplitMethod>("proporcional");

  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddEvent, setShowAddEvent] = useState(false);

  const earners = useMemo(() => members.filter((m) => m.monthlyIncome > 0), [members]);
  const children = useMemo(() => members.filter((m) => m.relation === "filho"), [members]);
  const totalIncome = useMemo(() => members.reduce((s, m) => s + m.monthlyIncome, 0), [members]);
  const totalSpent = useMemo(() => members.reduce((s, m) => s + m.monthlySpent, 0), [members]);

  const splitCalc = useSplitCalculation(earners, mockActualSpending, splitRules, splitMethod);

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
          <p className="text-muted-foreground">Gestão financeira familiar • Março 2026</p>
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

      <AddMemberDialog open={showAddMember} onOpenChange={setShowAddMember} />
      <AddAllowanceExpenseDialog
        open={showAddExpense}
        onOpenChange={setShowAddExpense}
        children={children}
        defaultChildId={children[0]?.id}
      />
      <AddEventDialog open={showAddEvent} onOpenChange={setShowAddEvent} />
    </div>
  );
}
