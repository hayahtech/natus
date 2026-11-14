import { z } from "zod";
import { CATEGORIAS } from "./schemas";
import type { Transacao } from "@/types/financeiro";

export const OPERADORES = ["contém", "começa com", "termina com", "igual a", "regex"] as const;
export type Operador = (typeof OPERADORES)[number];

export const regraCategoriaSchema = z.object({
  nome: z.string().min(2, "Mínimo 2 caracteres").max(60),
  campo: z.enum(["descricao", "conta"]).default("descricao"),
  operador: z.enum(OPERADORES).default("contém"),
  padrao: z.string().min(1, "Informe o padrão"),
  caseSensitive: z.boolean().default(false),
  categoriaDestino: z.enum(CATEGORIAS),
  prioridade: z.number().int().min(0).max(100).default(50),
  ativa: z.boolean().default(true),
});

export type RegraCategoriaForm = z.infer<typeof regraCategoriaSchema>;

export interface RegraCategoria extends RegraCategoriaForm {
  id: string;
  criadoEm: string;
  acertos: number;
}

function normalize(s: string, caseSensitive: boolean): string {
  return caseSensitive ? s : s.toLowerCase();
}

/** Verifica se uma transação casa com uma regra. */
export function casaRegra(tx: Pick<Transacao, "descricao" | "conta">, regra: RegraCategoria): boolean {
  if (!regra.ativa) return false;
  const valorCampo = regra.campo === "descricao" ? tx.descricao : tx.conta;
  const alvo = normalize(valorCampo ?? "", regra.caseSensitive);
  const padrao = normalize(regra.padrao, regra.caseSensitive);

  switch (regra.operador) {
    case "contém":      return alvo.includes(padrao);
    case "começa com":  return alvo.startsWith(padrao);
    case "termina com": return alvo.endsWith(padrao);
    case "igual a":     return alvo === padrao;
    case "regex": {
      try {
        const re = new RegExp(regra.padrao, regra.caseSensitive ? "" : "i");
        return re.test(valorCampo ?? "");
      } catch {
        return false;
      }
    }
  }
}

/** Aplica as regras em ordem de prioridade decrescente. Retorna a categoria sugerida ou null. */
export function categorizarTransacao(
  tx: Pick<Transacao, "descricao" | "conta">,
  regras: RegraCategoria[]
): { categoria: (typeof CATEGORIAS)[number]; regraId: string } | null {
  const ordenadas = [...regras].sort((a, b) => b.prioridade - a.prioridade);
  for (const regra of ordenadas) {
    if (casaRegra(tx, regra)) {
      return { categoria: regra.categoriaDestino, regraId: regra.id };
    }
  }
  return null;
}

/** Aplica regras em lote — útil para reprocessar histórico. */
export function aplicarLote(
  transacoes: Transacao[],
  regras: RegraCategoria[],
): Array<{ id: string; categoriaAtual: string; categoriaSugerida: string; regraId: string }> {
  const sugestoes: Array<{ id: string; categoriaAtual: string; categoriaSugerida: string; regraId: string }> = [];
  for (const tx of transacoes) {
    const r = categorizarTransacao(tx, regras);
    if (r && r.categoria !== tx.categoria) {
      sugestoes.push({
        id: tx.id,
        categoriaAtual: tx.categoria,
        categoriaSugerida: r.categoria,
        regraId: r.regraId,
      });
    }
  }
  return sugestoes;
}

// As regras moram no banco (natus_registros). O que segue só existe para trazer
// as regras que versões antigas guardaram cifradas no aparelho.
export const STORAGE_KEY = "natus:regras-categoria:v1";

export async function carregarRegrasDoAparelho(): Promise<RegraCategoria[]> {
  if (typeof localStorage === "undefined") return [];
  const { secureGetItem } = await import("./secure-storage");
  const raw = await secureGetItem(STORAGE_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as RegraCategoria[]) : [];
}

export function limparRegrasDoAparelho(): void {
  if (typeof localStorage === "undefined") return;
  void import("./secure-storage").then(({ secureRemoveItem }) => secureRemoveItem(STORAGE_KEY));
}
