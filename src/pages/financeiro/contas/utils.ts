import { Building2, CreditCard, TrendingUp, Wallet } from "lucide-react";
import type { Conta, TipoConta } from "@/types/financeiro";

export const tipoLabel: Record<TipoConta, string> = {
  corrente:     "Corrente",
  poupanca:     "Poupança",
  investimento: "Investimentos",
  cartao:       "Cartão",
};

export const tipoIcon: Record<TipoConta, React.ElementType> = {
  corrente:     Wallet,
  poupanca:     Building2,
  investimento: TrendingUp,
  cartao:       CreditCard,
};

export const neonByTipo: Record<TipoConta, string> = {
  corrente:     "neon-card",
  poupanca:     "neon-card-emerald",
  investimento: "neon-card-amber",
  cartao:       "neon-card-violet",
};

/** Recebe centavos. */
export function fmtVal(v: number) {
  return (Math.round(v) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
}

export const BANCOS_LISTA = ["Nubank", "Itaú", "Bradesco", "Santander", "Caixa", "BB", "Inter", "C6", "XP", "BTG", "Outro"];

export const COR_LETRA: Record<string, { cor: string; letra: string }> = {
  Nubank:    { cor: "bg-[hsl(var(--chart-2))]", letra: "N" },
  Itaú:      { cor: "bg-[hsl(var(--chart-3))]", letra: "I" },
  Bradesco:  { cor: "bg-[hsl(var(--chart-5))]", letra: "B" },
  Santander: { cor: "bg-[hsl(var(--chart-5))]", letra: "S" },
  Caixa:     { cor: "bg-[hsl(var(--chart-1))]", letra: "C" },
  BB:        { cor: "bg-[hsl(var(--chart-3))]", letra: "B" },
  Inter:     { cor: "bg-[hsl(var(--chart-3))]", letra: "I" },
  C6:        { cor: "bg-foreground", letra: "C" },
  XP:        { cor: "bg-foreground/80", letra: "X" },
  BTG:       { cor: "bg-[hsl(var(--chart-1))]", letra: "B" },
  Outro:     { cor: "bg-muted-foreground", letra: "?" },
};

export type FormConta = Pick<Conta, "banco" | "nome" | "tipo" | "saldo" | "ativa" | "pessoaId">;
export const FORM_VAZIO: FormConta = { banco: "Nubank", nome: "", tipo: "corrente", saldo: 0, ativa: true, pessoaId: null };
