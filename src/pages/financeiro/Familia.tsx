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
import { AcertoDialog } from "./familia/dialogs/AcertoDialog";
import { ConfigureAllowanceDialog } from "./familia/dialogs/ConfigureAllowanceDialog";
import { useSplitCalculation } from "./familia/hooks/useSplitCalculation";
import { useRegistros } from "@/hooks/useRegistros";
import { useContas } from "@/hooks/useContas";
import { useCreateTransacao, useTransacoes } from "@/hooks/useTransacoes";
import { acertoDoMes, montarAcerto } from "@/lib/acerto";
import { despesasPorCategoriaDoCasal } from "@/lib/pessoa";
import { capitalizarPrimeira } from "@/lib/format";
import { anoMes, hojeLocal } from "@/lib/painel";
import {
  DEFAULT_SPLIT_RULES,
  type AllowanceConfig,
  type AllowanceExpense,
  type FamilyEvent,
  type FamilyMember,
  type SplitMethod,
} from "./familia/types";



export default function Familia() {
  const { isEmpresarial } = useProfile();

  const membros = useRegistros<FamilyMember>("familia_membro");
  const mesadas = useRegistros<AllowanceConfig & { id: string }>("familia_mesada");
  const gastosMesada = useRegistros<AllowanceExpense>("familia_gasto_mesada");
  const eventos = useRegistros<FamilyEvent>("familia_evento");
  const { data: transacoes = [] } = useTransacoes();
  const { data: contas = [] } = useContas();
  const criarTransacao = useCreateTransacao();
  const mesAtual = anoMes(new Date());
  // Gasto do mês de cada membro vem dos lançamentos marcados com "De quem"
  const members = useMemo(
    () => membros.itens.map((m) => ({
      ...m,
      monthlySpent: transacoes
        .filter((t) => t.tipo === "despesa" && t.pessoaId === m.id && t.data.startsWith(mesAtual))
        .reduce((s, t) => s + t.valor, 0),
    })),
    [membros.itens, transacoes, mesAtual],
  );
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
  const [showAcerto, setShowAcerto] = useState(false);
  const [mesadaDoFilho, setMesadaDoFilho] = useState<string | null>(null);

  const earners = useMemo(() => members.filter((m) => m.monthlyIncome > 0), [members]);
  const children = useMemo(() => members.filter((m) => m.relation === "filho"), [members]);
  const totalIncome = useMemo(() => members.reduce((s, m) => s + m.monthlyIncome, 0), [members]);
  const totalSpent = useMemo(() => members.reduce((s, m) => s + m.monthlySpent, 0), [members]);

  // Divisão: o que cada um dos dois primeiros membros com renda gastou no mês (pelo "De quem" do lançamento)
  const gastosReais = useMemo(
    () => (earners.length >= 2 ? despesasPorCategoriaDoCasal(transacoes, earners[0].id, earners[1].id, mesAtual) : []),
    [transacoes, earners, mesAtual],
  );
  const splitCalc = useSplitCalculation(earners, gastosReais, splitRules, splitMethod);
  const acertoRegistrado = useMemo(() => acertoDoMes(transacoes, mesAtual), [transacoes, mesAtual]);
  const filhoDaMesada = children.find((c) => c.id === mesadaDoFilho);

  const registrarAcerto = async (conta: string) => {
    if (!splitCalc) return;
    const tx = montarAcerto({ totalDiff1: splitCalc.totalDiff1, m1: splitCalc.m1, m2: splitCalc.m2, conta, data: hojeLocal() });
    if (!tx) throw new Error("Não há diferença para acertar neste mês.");
    await criarTransacao.mutateAsync(tx);
  };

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
          <p className="text-muted-foreground">Gestão financeira familiar • {capitalizarPrimeira(new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" }))}</p>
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
            acertoRegistrado={acertoRegistrado}
            onRegistrarAcerto={() => setShowAcerto(true)}
          />
        </TabsContent>

        <TabsContent value="mesada">
          <MesadaTab
            children={children}
            allowances={allowances}
            expenses={allowanceExpenses}
            onAddExpense={() => setShowAddExpense(true)}
            onConfigure={setMesadaDoFilho}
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
      {splitCalc && splitCalc.totalDiff1 !== 0 && (
        <AcertoDialog
          open={showAcerto}
          onOpenChange={setShowAcerto}
          devedor={splitCalc.totalDiff1 > 0 ? splitCalc.m2.name : splitCalc.m1.name}
          credor={splitCalc.totalDiff1 > 0 ? splitCalc.m1.name : splitCalc.m2.name}
          valor={Math.abs(splitCalc.totalDiff1)}
          contas={contas}
          onConfirm={registrarAcerto}
        />
      )}
      {filhoDaMesada && (
        <ConfigureAllowanceDialog
          key={filhoDaMesada.id}
          open
          onOpenChange={(aberto) => { if (!aberto) setMesadaDoFilho(null); }}
          memberId={filhoDaMesada.id}
          memberName={filhoDaMesada.name}
          contas={contas}
          onSave={async (cfg) => { await mesadas.criar.mutateAsync(cfg); }}
        />
      )}
      <AddEventDialog
        open={showAddEvent}
        onOpenChange={setShowAddEvent}
        onSave={async (ev) => { await eventos.criar.mutateAsync(ev); }}
      />
    </div>
  );
}
