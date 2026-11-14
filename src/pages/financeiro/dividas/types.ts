export type TipoDivida = "cartao" | "financiamento" | "emprestimo" | "boleto";

export interface Divida {
  id: string;
  descricao: string;
  banco: string;
  tipo: TipoDivida;
  /** centavos */
  parcela: number;
  parcelasTotal: number;   // 0 = sem parcelas (fatura rotativa)
  parcelaAtual: number;
  diaVencimento: number;
  taxaJuros: number;       // % a.m.
  pago: boolean;
}

export const TIPO_LABELS: Record<TipoDivida, string> = {
  cartao:        "Cartão",
  financiamento: "Financiamento",
  emprestimo:    "Empréstimo",
  boleto:        "Boleto",
};

export const TIPO_CORES: Record<TipoDivida, string> = {
  cartao:        "bg-[hsl(var(--chart-2)/0.15)] text-[hsl(var(--chart-2))]",
  financiamento: "bg-warning/15 text-warning",
  emprestimo:    "bg-destructive/15 text-destructive",
  boleto:        "bg-info/15 text-info",
};

export const FORM_VAZIO: Omit<Divida, "id"> = {
  descricao: "",
  banco: "",
  tipo: "emprestimo",
  parcela: 0,
  parcelasTotal: 0,
  parcelaAtual: 0,
  diaVencimento: 10,
  taxaJuros: 0,
  pago: false,
};
