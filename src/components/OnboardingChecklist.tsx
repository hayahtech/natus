import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2, Circle, ChevronRight, X,
  Wallet, ArrowLeftRight, Target, CalendarClock, Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const DISMISSED_KEY = "natus:onboarding-dismissed";

export interface OnboardingStep {
  id: string;
  label: string;
  description: string;
  path: string;
  icon: React.ElementType;
  completed: boolean;
}

interface OnboardingChecklistProps {
  steps: OnboardingStep[];
}

export const ONBOARDING_STEPS = {
  contas: {
    id: "contas",
    label: "Cadastrar conta bancária",
    description: "Corrente, poupança, cartão ou investimentos — é a base de tudo.",
    path: "/contas",
    icon: Wallet,
  },
  transacoes: {
    id: "transacoes",
    label: "Registrar primeira transação",
    description: "Adicione uma receita ou despesa para começar a visualizar seus dados.",
    path: "/movimentacoes",
    icon: ArrowLeftRight,
  },
  metas: {
    id: "metas",
    label: "Criar uma meta financeira",
    description: "Defina um objetivo: reserva de emergência, viagem, troca de carro...",
    path: "/metas",
    icon: Target,
  },
  recorrentes: {
    id: "recorrentes",
    label: "Configurar lançamento recorrente",
    description: "Salário, aluguel, assinaturas — tudo que se repete todo mês.",
    path: "/recorrentes",
    icon: CalendarClock,
  },
  regras: {
    id: "regras",
    label: "Criar regra de categorização",
    description: "Automatize: 'iFood' → Alimentação, 'Uber' → Transporte.",
    path: "/regras-categoria",
    icon: Tag,
  },
} as const;

export function OnboardingChecklist({ steps }: OnboardingChecklistProps) {
  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem(DISMISSED_KEY) === "true";
  });

  const completedCount = steps.filter((s) => s.completed).length;
  const allDone = completedCount === steps.length;
  const progress = Math.round((completedCount / steps.length) * 100);
  const nextStep = steps.find((s) => !s.completed);

  useEffect(() => {
    if (allDone) {
      localStorage.setItem(DISMISSED_KEY, "true");
    }
  }, [allDone]);

  if (dismissed || allDone) return null;

  return (
    <div className="neon-card rounded-xl p-5 space-y-4 animate-fade-in-up">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-foreground">
            Primeiros passos
          </h2>
          <p className="text-xs text-muted-foreground">
            Configure o Natus para ele ficar útil de verdade — leva menos de 5 minutos.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-muted-foreground">
            {completedCount}/{steps.length}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-muted-foreground hover:text-foreground"
            onClick={() => {
              localStorage.setItem(DISMISSED_KEY, "true");
              setDismissed(true);
            }}
            title="Dispensar"
            aria-label="Dispensar checklist"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <Progress value={progress} className="h-1.5" />

      <div className="space-y-1">
        {steps.map((step) => {
          const Icon = step.icon;
          const isNext = nextStep?.id === step.id;

          return (
            <Link
              key={step.id}
              to={step.path}
              className={[
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors",
                step.completed
                  ? "opacity-60"
                  : isNext
                    ? "bg-primary/5 border border-primary/20 hover:bg-primary/10"
                    : "hover:bg-muted/50",
              ].join(" ")}
            >
              <div className="shrink-0">
                {step.completed ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground/40" />
                )}
              </div>

              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-muted/60">
                <Icon className="h-4 w-4 text-muted-foreground" />
              </div>

              <div className="flex-1 min-w-0">
                <p className={[
                  "text-sm font-medium leading-tight",
                  step.completed ? "line-through text-muted-foreground" : "text-foreground",
                ].join(" ")}>
                  {step.label}
                </p>
                {isNext && (
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {step.description}
                  </p>
                )}
              </div>

              {!step.completed && (
                <ChevronRight className="h-4 w-4 text-muted-foreground/50 shrink-0" />
              )}
            </Link>
          );
        })}
      </div>

      {nextStep && (
        <div className="pt-1">
          <Button size="sm" className="w-full" asChild>
            <Link to={nextStep.path}>
              Próximo: {nextStep.label}
              <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
