import { useState } from "react";
import { Search, Filter, X, ChevronDown, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { useTransacaoStore, type FiltroTransacoes } from "@/stores/transacaoStore";
import { CATEGORIAS, TIPOS_TX } from "@/lib/schemas";

interface FiltroTransacoesProps {
  contas?: string[];
  onFiltroChange?: (filtros: FiltroTransacoes) => void;
  className?: string;
}

const TIPO_LABELS: Record<string, string> = {
  todas: "Todos os tipos",
  receita: "Receitas",
  despesa: "Despesas",
  transferencia: "Transferências",
};

const STATUS_LABELS: Record<string, string> = {
  todas: "Todos os status",
  confirmada: "Confirmadas",
  pendente: "Pendentes",
};

function contarFiltrosAtivos(f: FiltroTransacoes): number {
  let n = 0;
  if (f.tipo !== "todas") n++;
  if (f.categoria) n++;
  if (f.conta) n++;
  if (f.status !== "todas") n++;
  if (f.dataInicio) n++;
  if (f.dataFim) n++;
  if (f.valorMin !== null) n++;
  if (f.valorMax !== null) n++;
  return n;
}

export function FiltroTransacoes({ contas = [], onFiltroChange, className }: FiltroTransacoesProps) {
  const { filtros, setFiltros, resetFiltros } = useTransacaoStore();
  const [aberto, setAberto] = useState(false);
  const ativos = contarFiltrosAtivos(filtros);

  function atualizar(parcial: Partial<FiltroTransacoes>) {
    setFiltros(parcial);
    onFiltroChange?.({ ...filtros, ...parcial });
  }

  function limpar() {
    resetFiltros();
    onFiltroChange?.({
      tipo: "todas", busca: "", categoria: null, conta: null,
      status: "todas", dataInicio: null, dataFim: null, valorMin: null, valorMax: null,
    });
  }

  return (
    <div className={["flex items-center gap-2 flex-wrap", className].join(" ")}>
      {/* Busca rápida */}
      <div className="relative flex-1 min-w-[200px] max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar descrição ou categoria..."
          value={filtros.busca}
          onChange={(e) => atualizar({ busca: e.target.value })}
          className="pl-9 h-9 text-sm"
        />
        {filtros.busca && (
          <button
            onClick={() => atualizar({ busca: "" })}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Tipo (pill rápido) */}
      <Select
        value={filtros.tipo}
        onValueChange={(v) => atualizar({ tipo: v as FiltroTransacoes["tipo"] })}
      >
        <SelectTrigger className="w-[150px] h-9 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">{TIPO_LABELS["todas"]}</SelectItem>
          {TIPOS_TX.map(t => (
            <SelectItem key={t} value={t}>{TIPO_LABELS[t]}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Filtros avançados (popover) */}
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-9 gap-2 relative">
            <SlidersHorizontal className="h-4 w-4" />
            Filtros
            {ativos > 0 && (
              <Badge className="absolute -top-1.5 -right-1.5 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-primary text-white rounded-full">
                {ativos}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-80 p-4 space-y-4" align="end">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-medium text-sm">
              <Filter className="h-4 w-4 text-primary" />
              Filtros avançados
            </div>
            {ativos > 0 && (
              <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={limpar}>
                <X className="h-3 w-3 mr-1" /> Limpar
              </Button>
            )}
          </div>

          <Separator />

          {/* Categoria */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Categoria</Label>
            <Select
              value={filtros.categoria ?? "todas"}
              onValueChange={(v) => atualizar({ categoria: v === "todas" ? null : v })}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue placeholder="Todas as categorias" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as categorias</SelectItem>
                {CATEGORIAS.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Conta */}
          {contas.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Conta</Label>
              <Select
                value={filtros.conta ?? "todas"}
                onValueChange={(v) => atualizar({ conta: v === "todas" ? null : v })}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Todas as contas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as contas</SelectItem>
                  {contas.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Status */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Status</Label>
            <Select
              value={filtros.status}
              onValueChange={(v) => atualizar({ status: v as FiltroTransacoes["status"] })}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Período */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Período</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[10px] text-muted-foreground">De</Label>
                <Input
                  type="date"
                  value={filtros.dataInicio ?? ""}
                  onChange={(e) => atualizar({ dataInicio: e.target.value || null })}
                  className="h-8 text-xs"
                />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Até</Label>
                <Input
                  type="date"
                  value={filtros.dataFim ?? ""}
                  onChange={(e) => atualizar({ dataFim: e.target.value || null })}
                  className="h-8 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Range de valor */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Valor (R$)</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[10px] text-muted-foreground">Mínimo</Label>
                <Input
                  type="number"
                  placeholder="0,00"
                  value={filtros.valorMin ?? ""}
                  onChange={(e) => atualizar({ valorMin: e.target.value ? Number(e.target.value) : null })}
                  className="h-8 text-xs"
                  min={0}
                />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Máximo</Label>
                <Input
                  type="number"
                  placeholder="Sem limite"
                  value={filtros.valorMax ?? ""}
                  onChange={(e) => atualizar({ valorMax: e.target.value ? Number(e.target.value) : null })}
                  className="h-8 text-xs"
                  min={0}
                />
              </div>
            </div>
          </div>

          {/* Badges de filtros ativos */}
          {ativos > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {filtros.categoria && (
                <Badge variant="secondary" className="text-xs gap-1">
                  {filtros.categoria}
                  <X className="h-2.5 w-2.5 cursor-pointer" onClick={() => atualizar({ categoria: null })} />
                </Badge>
              )}
              {filtros.conta && (
                <Badge variant="secondary" className="text-xs gap-1">
                  {filtros.conta}
                  <X className="h-2.5 w-2.5 cursor-pointer" onClick={() => atualizar({ conta: null })} />
                </Badge>
              )}
              {filtros.dataInicio && (
                <Badge variant="secondary" className="text-xs gap-1">
                  Desde {filtros.dataInicio}
                  <X className="h-2.5 w-2.5 cursor-pointer" onClick={() => atualizar({ dataInicio: null })} />
                </Badge>
              )}
            </div>
          )}
        </PopoverContent>
      </Popover>

      {/* Indicador de filtros ativos fora do popover */}
      {ativos > 0 && (
        <Button variant="ghost" size="sm" className="h-9 text-xs text-muted-foreground gap-1" onClick={limpar}>
          <X className="h-3.5 w-3.5" />
          Limpar filtros
        </Button>
      )}
    </div>
  );
}

export default FiltroTransacoes;
