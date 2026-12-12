// Acerto da divisão de despesas entre os dois membros da família (aba Divisão).
// Dinheiro sempre em centavos inteiros.
import type { Transacao } from "@/types/financeiro";

/** Categoria fixa dos lançamentos de acerto: é como o app reconhece que o mês já foi acertado. */
export const CATEGORIA_ACERTO = "Acerto da divisão";

interface Membro {
  id: string;
  name: string;
}

interface Entrada {
  /** Quanto o 1º membro pagou a mais (positivo) ou a menos (negativo) do que deveria, em centavos. */
  totalDiff1: number;
  m1: Membro;
  m2: Membro;
  /** Nome da conta de onde saiu o dinheiro (o campo `conta` do lançamento). */
  conta: string;
  /** Data do acerto, AAAA-MM-DD. */
  data: string;
}

/**
 * Lançamento do acerto: uma transferência do devedor para o credor.
 * Devolve null quando não há o que acertar.
 *
 * É `transferencia`, não `despesa`: o acerto não entra na conta de quem gastou quanto
 * (a divisão só soma despesas), então registrar o acerto não muda o cálculo que o gerou.
 */
export function montarAcerto({ totalDiff1, m1, m2, conta, data }: Entrada): Omit<Transacao, "id"> | null {
  if (!Number.isInteger(totalDiff1) || totalDiff1 === 0) return null;
  // diff1 > 0: o 1º pagou a mais, então o 2º deve ao 1º. diff1 < 0: o contrário.
  const [devedor, credor] = totalDiff1 > 0 ? [m2, m1] : [m1, m2];
  return {
    data,
    descricao: `Acerto da divisão: ${devedor.name} para ${credor.name}`,
    categoria: CATEGORIA_ACERTO,
    conta,
    tipo: "transferencia",
    valor: Math.abs(totalDiff1),
    status: "confirmada",
    pessoaId: devedor.id,
  };
}

/** Acerto já registrado no mês (AAAA-MM), se houver — evita registrar duas vezes. */
export function acertoDoMes(txs: Transacao[], mes: string): Transacao | undefined {
  return txs.find((t) => t.tipo === "transferencia" && t.categoria === CATEGORIA_ACERTO && t.data.startsWith(mes));
}
