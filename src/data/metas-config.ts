export interface AporteFinanceiro {
  id: string;
  meta_id: string;
  date: string;
  /** centavos */
  amount: number;
  instrument_id: string;
  observation: string;
}

export interface MetaFinanceira {
  id: string;
  name: string;
  emoji: string;
  category: string;
  /** centavos */
  target_amount: number;
  /** centavos */
  current_amount: number;
  instrument_id: string;
  target_date: string | null;
  priority: "alta" | "media" | "baixa";
  color: string;
  observations: string;
  created_at: string;
  completed_at: string | null;
  aportes: AporteFinanceiro[];
}

export const metaEmojis: string[] = [
  "🛡️", "✈️", "🚗", "🏠", "📚", "🌅", "📈", "🎯", "💍", "🎓", "💼", "🏥",
];

export const metaCategories: string[] = [
  "Reserva de emergência",
  "Viagem",
  "Veículo",
  "Imóvel",
  "Educação",
  "Aposentadoria",
  "Investimento",
  "Outros",
];

// HSL triplet strings — consumidos como `hsl(${c})` no MetasFinanceiras
export const metaColors: string[] = [
  "239 84% 67%", // indigo
  "262 83% 58%", // violet
  "38 92% 50%",  // amber
  "160 84% 39%", // emerald
  "217 91% 60%", // blue
  "350 89% 60%", // rose
  "173 80% 40%", // teal
  "215 16% 47%", // slate
];
