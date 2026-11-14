import { toast } from "@/hooks/use-toast";
import type { Divida } from "./types";

export function diasParaVencer(dia: number) {
  const hoje = new Date();
  const v = new Date(hoje.getFullYear(), hoje.getMonth(), dia);
  if (v < hoje) v.setMonth(v.getMonth() + 1);
  return Math.ceil((v.getTime() - hoje.getTime()) / 86_400_000);
}

export function urgClass(dias: number) {
  if (dias <= 3) return "text-destructive font-semibold";
  if (dias <= 7) return "text-warning font-medium";
  return "text-muted-foreground";
}

export function residual(d: Divida) {
  if (d.parcelasTotal === 0) return d.parcela;
  return d.parcela * (d.parcelasTotal - d.parcelaAtual);
}

/** Valores derivados de uma dívida, usados pela tabela e pelos cartões. */
export function detalhesDivida(d: Divida) {
  const temParcelas = d.parcelasTotal > 0;
  return {
    temParcelas,
    restantes: temParcelas ? d.parcelasTotal - d.parcelaAtual : 0,
    progresso: temParcelas ? (d.parcelaAtual / d.parcelasTotal) * 100 : 0,
    dias: diasParaVencer(d.diaVencimento),
  };
}

export const falhou = (acao: string) => (e: Error) =>
  toast({ title: `Não foi possível ${acao}`, description: e.message, variant: "destructive" });
