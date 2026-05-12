import { useState } from "react";
import { Trash2, Edit2, Plus, ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { OperacaoBolsaForm } from "@/lib/schemas";

interface Props {
  operacoes: OperacaoBolsaForm[];
  corretora: string;
  data: string;
  erros?: string[];
  onAtualizarOperacoes?: (operacoes: OperacaoBolsaForm[]) => void;
}

export default function VisualizadorNotaCorretagem({
  operacoes,
  corretora,
  data,
  erros = [],
  onAtualizarOperacoes,
}: Props) {
  const [expandido, setExpandido] = useState(true);
  const [editando, setEditando] = useState<string | null>(null);

  const remover = (idx: number) => {
    const novaTaxas = operacoes.filter((_, i) => i !== idx);
    onAtualizarOperacoes?.(novaTaxas);
  };

  const valorTotalOperacoes = operacoes.reduce((sum, op) => sum + op.valor, 0);
  const taxaTotal = operacoes.reduce((sum, op) => sum + (op.taxa || 0), 0);

  return (
    <div className="neon-card rounded-xl p-5 space-y-4">
      {/* Header */}
      <button
        onClick={() => setExpandido(!expandido)}
        className="w-full flex items-center justify-between"
      >
        <div className="text-left">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-foreground">Operações Extraídas</h3>
            <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full font-mono">
              {operacoes.length}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {corretora} • {new Date(data).toLocaleDateString("pt-BR")}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-foreground">
            R$ {valorTotalOperacoes.toFixed(2).replace(".", ",")}
          </p>
          {expandido ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground ml-auto" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground ml-auto" />
          )}
        </div>
      </button>

      {/* Erros */}
      {erros.length > 0 && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 space-y-1">
          <p className="text-xs font-semibold text-destructive">Avisos ao processar:</p>
          {erros.map((erro, i) => (
            <p key={i} className="text-xs text-destructive/90">{erro}</p>
          ))}
        </div>
      )}

      {/* Content */}
      {expandido && (
        <div className="space-y-3 pt-3 border-t border-border">
          {operacoes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhuma operação extraída
            </p>
          ) : (
            <>
              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-2 text-muted-foreground font-medium">Ativo</th>
                      <th className="text-center py-2 px-2 text-muted-foreground font-medium">Tipo</th>
                      <th className="text-right py-2 px-2 text-muted-foreground font-medium">Qtd</th>
                      <th className="text-right py-2 px-2 text-muted-foreground font-medium">Preço</th>
                      <th className="text-right py-2 px-2 text-muted-foreground font-medium">Valor</th>
                      <th className="text-right py-2 px-2 text-muted-foreground font-medium">Taxa</th>
                      <th className="text-center py-2 px-2 text-muted-foreground font-medium">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {operacoes.map((op, idx) => (
                      <tr key={idx} className="border-b border-border/50 hover:bg-primary/5">
                        <td className="py-2 px-2 font-semibold text-foreground">{op.ativo}</td>
                        <td className="py-2 px-2 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            op.tipo === "compra" ? "bg-blue-500/20 text-blue-600" : "bg-red-500/20 text-red-600"
                          }`}>
                            {op.tipo === "compra" ? "C" : "V"}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-mono">{op.quantidade.toFixed(0)}</td>
                        <td className="py-2 px-2 text-right font-mono text-muted-foreground">
                          R$ {op.preco.toFixed(2).replace(".", ",")}
                        </td>
                        <td className="py-2 px-2 text-right font-mono font-semibold">
                          R$ {op.valor.toFixed(2).replace(".", ",")}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-muted-foreground">
                          {(op.taxa || 0) > 0 ? `R$ ${op.taxa.toFixed(2).replace(".", ",")}` : "-"}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            onClick={() => remover(idx)}
                            className="text-muted-foreground hover:text-destructive transition-colors"
                            title="Remover"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Summary */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-xs">
                <div>
                  <p className="text-muted-foreground">Total de Operações</p>
                  <p className="font-semibold text-foreground">{operacoes.length}</p>
                </div>
                <div className="text-right">
                  <p className="text-muted-foreground">Valor Total</p>
                  <p className="font-semibold text-foreground">
                    R$ {valorTotalOperacoes.toFixed(2).replace(".", ",")}
                  </p>
                </div>
                {taxaTotal > 0 && (
                  <>
                    <div>
                      <p className="text-muted-foreground">Total de Taxas</p>
                      <p className="font-semibold text-destructive">
                        R$ {taxaTotal.toFixed(2).replace(".", ",")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">Valor Líquido</p>
                      <p className="font-semibold text-foreground">
                        R$ {(valorTotalOperacoes - taxaTotal).toFixed(2).replace(".", ",")}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
