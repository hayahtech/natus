import { Eye, EyeOff } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { fmtVal } from "../utils";

interface Props {
  mostrarSaldo: boolean;
  onAlternarSaldo: () => void;
  totalAtivo: number;
  totalLiquido: number;
  totalInvest: number;
  qtdAtivas: number;
}

export function ResumoContas({ mostrarSaldo, onAlternarSaldo, totalAtivo, totalLiquido, totalInvest, qtdAtivas }: Props) {
  return (
    <HeroCard
      variant="teal-cyan"
      label="Patrimônio total consolidado"
      value={mostrarSaldo ? `R$ ${fmtVal(totalAtivo)}` : "R$ ••••••"}
      action={
        <button
          onClick={onAlternarSaldo}
          className="p-1.5 rounded-lg bg-primary-foreground/20 hover:bg-primary-foreground/30 transition-colors"
          title={mostrarSaldo ? "Ocultar saldos" : "Mostrar saldos"}
        >
          {mostrarSaldo ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
      }
      badges={[
        `Disponível: ${mostrarSaldo ? `R$ ${fmtVal(totalLiquido)}` : "••••"}`,
        `Investido: ${mostrarSaldo ? `R$ ${fmtVal(totalInvest)}` : "••••"}`,
        `${qtdAtivas} contas ativas`,
      ]}
    />
  );
}
