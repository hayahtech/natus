/**
 * Classificação das categorias de despesa nos blocos do 50/30/20.
 * Fonte única para Orçamento Familiar e Análise de Gastos: as duas telas
 * precisam concordar sobre o que é necessidade, desejo e poupança.
 */
export type BlocoGasto = "necessidades" | "desejos" | "poupanca";

const DESEJOS = /lazer|restaur|delivery|stream|assinat|roupa|viag|presente|\bbar(es)?\b/i;
const POUPANCA = /invest|meta|reserva|poupan|aporte/i;
const ASSINATURA = /assinat|stream/i;

export const ICONE_BLOCO: Record<BlocoGasto, string> = { necessidades: "🏠", desejos: "🎉", poupanca: "💰" };

/** Poupança tem prioridade: "Aporte em viagem" é dinheiro guardado, não gasto. */
export function blocoDe(categoria: string): BlocoGasto {
  if (POUPANCA.test(categoria)) return "poupanca";
  if (DESEJOS.test(categoria)) return "desejos";
  return "necessidades";
}

export const ehAssinatura = (categoria: string) => ASSINATURA.test(categoria);
