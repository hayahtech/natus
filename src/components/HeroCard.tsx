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

const GRADIENT: Record<HeroVariant, string> = {
  "purple-pink":   "bg-gradient-to-br from-purple-600 via-pink-500 to-rose-500",
  "emerald-teal":  "bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600",
  "amber-orange":  "bg-gradient-to-br from-amber-500 via-orange-500 to-red-400",
  "green-emerald": "bg-gradient-to-br from-green-600 via-emerald-500 to-teal-500",
  "indigo-blue":   "bg-gradient-to-br from-indigo-600 via-blue-500 to-cyan-500",
  "rose-fuchsia":  "bg-gradient-to-br from-rose-500 via-pink-500 to-fuchsia-600",
  "violet-purple": "bg-gradient-to-br from-violet-600 via-purple-500 to-indigo-500",
  "red-rose":      "bg-gradient-to-br from-red-600 via-rose-500 to-orange-500",
  "blue-violet":   "bg-gradient-to-br from-blue-600 via-indigo-500 to-violet-500",
  "teal-cyan":     "bg-gradient-to-br from-teal-600 via-cyan-500 to-blue-500",
  "amber-lime":    "bg-gradient-to-br from-amber-500 via-yellow-500 to-lime-500",
  "cyan-sky":      "bg-gradient-to-br from-cyan-500 via-sky-500 to-blue-500",
  "slate-zinc":    "bg-gradient-to-br from-slate-600 via-slate-500 to-zinc-500",
  "orange-amber":  "bg-gradient-to-br from-orange-500 via-amber-500 to-yellow-400",
  "fuchsia-purple":"bg-gradient-to-br from-fuchsia-600 via-pink-500 to-purple-500",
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
        GRADIENT[variant],
        "rounded-2xl p-6 shadow-xl border-none relative overflow-hidden animate-fade-in-up",
        className
      )}
    >
      {/* Brilho decorativo no canto */}
      <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-white/10 -translate-y-16 translate-x-16 blur-2xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-black/10 translate-y-10 -translate-x-8 blur-xl pointer-events-none" />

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
        <div className="font-mono-numbers text-3xl font-black text-white mb-4 leading-tight drop-shadow-sm">
          {value}
        </div>

        {/* Badges translúcidos */}
        {badges && badges.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {badges.map((badge, i) => (
              <span
                key={i}
                className="text-xs bg-white/20 backdrop-blur-sm text-white px-3 py-1 rounded-full font-medium border border-white/10"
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
