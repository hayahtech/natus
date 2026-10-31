import type React from "react";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Gradientes disponíveis — um por página para identidade visual única
export type HeroVariant =
  | "purple-pink"      // OrcamentoFamiliar
  | "emerald-teal"     // MetasFinanceiras
  | "amber-orange"     // ComprasPlanejadas
  | "green-emerald"    // Investimentos
  | "indigo-blue"      // Aposentadoria
  | "rose-fuchsia"     // SaudeFinanceira
  | "violet-purple"    // AnaliseGastos
  | "red-rose"         // Dividas
  | "blue-violet"      // Movimentacoes
  | "teal-cyan"        // Contas
  | "amber-lime"       // Consorcios
  | "cyan-sky"         // Familia
  | "slate-zinc"       // ProtecaoGarantias
  | "orange-amber"     // DoacoesExercicio
  | "fuchsia-purple";  // GastosPorPessoa

// Matiz de partida, matiz de chegada e saturação — o CSS (.hero-surface) monta a malha
const TOM: Record<HeroVariant, [number, number, string]> = {
  "purple-pink":    [278, 336, "62%"],
  "emerald-teal":   [158, 190, "66%"],
  "amber-orange":   [36,  14,  "82%"],
  "green-emerald":  [140, 166, "58%"],
  "indigo-blue":    [234, 200, "64%"],
  "rose-fuchsia":   [346, 302, "64%"],
  "violet-purple":  [258, 286, "56%"],
  "red-rose":       [2,   340, "68%"],
  "blue-violet":    [212, 258, "66%"],
  "teal-cyan":      [176, 198, "70%"],
  "amber-lime":     [40,  78,  "70%"],
  "cyan-sky":       [188, 206, "72%"],
  "slate-zinc":     [214, 232, "18%"],
  "orange-amber":   [24,  42,  "84%"],
  "fuchsia-purple": [300, 270, "56%"],
};

interface HeroCardProps {
  variant: HeroVariant;
  label: string;
  value: ReactNode;
  badges?: ReactNode[];       // badges translúcidos brancos
  action?: ReactNode;         // botão/ícone no canto superior direito
  footer?: ReactNode;         // linha inferior (ex: subtítulos adicionais)
  className?: string;
}

export function HeroCard({
  variant,
  label,
  value,
  badges,
  action,
  footer,
  className,
}: HeroCardProps) {
  return (
    <div
      className={cn(
        "hero-surface rounded-2xl p-6 animate-fade-in-up",
        className
      )}
      style={{ "--h1": TOM[variant][0], "--h2": TOM[variant][1], "--s": TOM[variant][2] } as React.CSSProperties}
    >

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <p className="text-sm font-semibold text-white/80 uppercase tracking-wider">
            {label}
          </p>
          {action && (
            <div className="text-white/70 hover:text-white transition-colors">
              {action}
            </div>
          )}
        </div>

        {/* Valor principal */}
        <div className="font-mono-numbers text-3xl font-medium tracking-tight text-white mb-4 leading-tight [text-shadow:0_1px_12px_rgb(0_0_0/0.18)]">
          {value}
        </div>

        {/* Badges translúcidos */}
        {badges && badges.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {badges.map((badge, i) => (
              <span
                key={i}
                className="text-xs bg-white/15 backdrop-blur-md text-white px-3 py-1 rounded-full font-medium shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_0_0_1px_rgb(255_255_255/0.12)]"
              >
                {badge}
              </span>
            ))}
          </div>
        )}

        {/* Footer opcional */}
        {footer && (
          <div className="mt-4 pt-3 border-t border-white/20 text-white/75 text-sm">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
