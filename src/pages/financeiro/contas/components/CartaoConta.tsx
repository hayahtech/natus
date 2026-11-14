import { Pencil, Trash2, RefreshCw, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import type { Conta } from "@/types/financeiro";
import { fmtVal, neonByTipo, tipoIcon, tipoLabel } from "../utils";

interface Props {
  conta: Conta;
  mostrarSaldo: boolean;
  onEditar: (conta: Conta) => void;
  onExcluir: (id: string) => void;
}

export function CartaoConta({ conta, mostrarSaldo, onEditar, onExcluir }: Props) {
  const navigate = useNavigate();
  const Icon = tipoIcon[conta.tipo];
  return (
    <div className={`${neonByTipo[conta.tipo]} rounded-xl p-4 space-y-3 ${!conta.ativa ? "opacity-50" : ""}`}>
      {/* Cabeçalho */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`w-8 h-8 rounded-lg ${conta.cor} flex items-center justify-center shrink-0`}>
            <span className="text-primary-foreground font-black text-sm">{conta.letra}</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground leading-none">{conta.banco}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{conta.nome}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="secondary" className="text-xs gap-1">
            <Icon className="h-2.5 w-2.5" />
            {tipoLabel[conta.tipo]}
          </Badge>
          <button
            onClick={() => onEditar(conta)}
            aria-label={`Editar conta ${conta.nome}`}
            className="w-9 h-9 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            onClick={() => onExcluir(conta.id)}
            aria-label={`Excluir conta ${conta.nome}`}
            className="w-9 h-9 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Saldo */}
      <div>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Saldo</p>
        <p className="text-xl font-bold text-foreground mt-0.5">
          {mostrarSaldo ? `R$ ${fmtVal(conta.saldo)}` : "R$ ••••••"}
        </p>
      </div>

      {/* Rodapé */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <RefreshCw className="h-2.5 w-2.5" />
          {new Date(conta.ultimaSync).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
        </span>
        <div className="flex gap-1 flex-wrap justify-end">
          <button
            onClick={() => navigate("/movimentacoes")}
            className="text-xs text-primary flex items-center gap-0.5 hover:underline"
          >
            <ArrowDownLeft className="h-3 w-3" /> Extrato
          </button>
          <span className="text-muted-foreground/40 text-xs">·</span>
          <button
              onClick={() => navigate("/importar-extrato")}
              className="text-xs text-primary flex items-center gap-0.5 hover:underline"
            >
              <ArrowUpRight className="h-3 w-3" /> {conta.tipo === "cartao" ? "Importar fatura" : "Importar"}
            </button>
        </div>
      </div>
    </div>
  );
}
