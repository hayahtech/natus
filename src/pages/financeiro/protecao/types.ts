export interface WarrantyProduct {
  id: string;
  name: string;
  category: "eletronico" | "eletrodomestico" | "veiculo" | "ferramenta" | "outro";
  purchaseDate: string;
  /** centavos */
  price: number;
  store: string;
  legalWarrantyDays: number;
  manufacturerWarrantyMonths: number;
  extendedWarrantyMonths: number;
  serialNumber: string;
  notes: string;
}

export interface InsurancePolicy {
  id: string;
  type: "vida" | "saude" | "veiculo" | "residencial" | "odontologico" | "viagem" | "acidentes" | "prestamista" | "outro";
  insurer: string;
  policyNumber: string;
  beneficiary: string;
  /** centavos */
  coverageAmount: number;
  /** centavos */
  premiumAmount: number;
  premiumFrequency: "mensal" | "trimestral" | "semestral" | "anual";
  startDate: string;
  endDate: string;
  claimsPhone: string;
  coverages: string[];
  exclusions: string;
}

export interface ImportantDocument {
  id: string;
  name: string;
  category: "pessoal" | "imovel" | "veiculo" | "financeiro" | "saude" | "outro";
  familyMember: string;
  documentDate: string;
  expiryDate?: string;
  notes: string;
}

export const WARRANTY_CATEGORY_LABELS: Record<string, string> = { eletronico: "Eletrônico", eletrodomestico: "Eletrodoméstico", veiculo: "Veículo", ferramenta: "Ferramenta", outro: "Outro" };
export const WARRANTY_CATEGORY_ICONS: Record<string, string> = { eletronico: "📱", eletrodomestico: "🏠", veiculo: "🚗", ferramenta: "🔧", outro: "📦" };

export const INSURANCE_TYPE_LABELS: Record<string, string> = { vida: "Vida", saude: "Saúde", veiculo: "Veículo", residencial: "Residencial", odontologico: "Odontológico", viagem: "Viagem", acidentes: "Acidentes Pessoais", prestamista: "Prestamista", outro: "Outro" };
export const INSURANCE_TYPE_ICONS: Record<string, string> = { vida: "❤️", saude: "🏥", veiculo: "🚗", residencial: "🏠", odontologico: "🦷", viagem: "✈️", acidentes: "🩹", prestamista: "📄", outro: "📋" };

export const DOC_CATEGORY_LABELS: Record<string, string> = { pessoal: "Pessoal", imovel: "Imóvel", veiculo: "Veículo", financeiro: "Financeiro", saude: "Saúde", outro: "Outro" };
export const DOC_CATEGORY_ICONS: Record<string, string> = { pessoal: "🪪", imovel: "🏠", veiculo: "🚗", financeiro: "💰", saude: "🏥", outro: "📄" };

export const FREQ_TO_MONTHLY: Record<string, number> = { mensal: 1, trimestral: 3, semestral: 6, anual: 12 };
