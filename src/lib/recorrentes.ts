import { z } from "zod";
import { reaisParaCentavos } from "./dinheiro";
import { CATEGORIAS, STATUS_TX } from "./schemas";
import type { Transacao, TipoTx } from "@/types/financeiro";

export const FREQUENCIAS = ["semanal", "quinzenal", "mensal", "bimestral", "trimestral", "anual"] as const;
export type Frequencia = (typeof FREQUENCIAS)[number];

export const recorrenteSchema = z.object({
  descricao: z.string().min(2).max(100).trim(),
  valor: z.number().int().positive(), // centavos
  tipo: z.enum(["receita", "despesa"]),
  categoria: z.enum(CATEGORIAS),
  conta: z.string().min(1),
  status: z.enum(STATUS_TX).default("confirmada"),
  observacao: z.string().max(500).optional(),
  frequencia: z.enum(FREQUENCIAS),
  diaDoMes: z.number().int().min(1).max(31).optional(),
  diaDaSemana: z.number().int().min(0).max(6).optional(),
  dataInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dataFim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  ativa: z.boolean().default(true),
});

export type RecorrenteForm = z.infer<typeof recorrenteSchema>;

export interface TransacaoRecorrente extends RecorrenteForm {
  id: string;
  criadoEm: string;
  ultimaGeracao?: string;
}

const MS_DIA = 86_400_000;

function toDate(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  const targetMonth = d.getUTCMonth() + months;
  d.setUTCMonth(targetMonth);
  if (d.getUTCMonth() !== ((targetMonth % 12) + 12) % 12) {
    d.setUTCDate(0);
  }
  return d;
}

/** Calcula a próxima data a partir de um ponto, respeitando a frequência da regra. */
export function proximaData(regra: TransacaoRecorrente, depoisDe: Date = new Date()): Date | null {
  const inicio = toDate(regra.dataInicio);
  const fim = regra.dataFim ? toDate(regra.dataFim) : null;
  const cursor = new Date(depoisDe);

  let candidato: Date;
  switch (regra.frequencia) {
    case "semanal":
    case "quinzenal": {
      const passo = regra.frequencia === "semanal" ? 7 : 14;
      candidato = new Date(inicio);
      while (candidato <= cursor) {
        candidato = new Date(candidato.getTime() + passo * MS_DIA);
      }
      if (regra.diaDaSemana !== undefined) {
        const delta = (regra.diaDaSemana - candidato.getUTCDay() + 7) % 7;
        candidato = new Date(candidato.getTime() + delta * MS_DIA);
      }
      break;
    }
    case "mensal":
    case "bimestral":
    case "trimestral": {
      const passo = regra.frequencia === "mensal" ? 1 : regra.frequencia === "bimestral" ? 2 : 3;
      let base = new Date(inicio);
      while (base <= cursor) base = addMonths(base, passo);
      if (regra.diaDoMes) {
        const ano = base.getUTCFullYear();
        const mes = base.getUTCMonth();
        const ultimoDia = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
        base.setUTCDate(Math.min(regra.diaDoMes, ultimoDia));
      }
      candidato = base;
      break;
    }
    case "anual": {
      let base = new Date(inicio);
      while (base <= cursor) base = addMonths(base, 12);
      candidato = base;
      break;
    }
  }

  if (fim && candidato > fim) return null;
  return candidato;
}

/** Materializa todas as ocorrências de uma regra até uma data limite (inclusive). */
export function gerarOcorrencias(
  regra: TransacaoRecorrente,
  ate: Date = new Date(),
): Array<Omit<Transacao, "id">> {
  if (!regra.ativa) return [];
  const ocorrencias: Array<Omit<Transacao, "id">> = [];
  const partida = regra.ultimaGeracao ? toDate(regra.ultimaGeracao) : toDate(regra.dataInicio);
  let cursor = regra.ultimaGeracao
    ? proximaData(regra, partida)
    : (toDate(regra.dataInicio) <= ate ? toDate(regra.dataInicio) : null);

  let safety = 0;
  while (cursor && cursor <= ate && safety++ < 500) {
    ocorrencias.push({
      data: toISO(cursor),
      descricao: regra.descricao,
      categoria: regra.categoria,
      conta: regra.conta,
      tipo: regra.tipo as TipoTx,
      valor: regra.valor,
      status: regra.status,
      observacao: regra.observacao,
    });
    cursor = proximaData(regra, cursor);
  }
  return ocorrencias;
}

// As regras moram no banco (natus_registros). O que segue só existe para trazer
// as regras que versões antigas guardaram cifradas no aparelho.
export const STORAGE_KEY = "natus:recorrentes:v1";

export async function carregarRegrasDoAparelho(): Promise<TransacaoRecorrente[]> {
  if (typeof localStorage === "undefined") return [];
  const { secureGetItem } = await import("./secure-storage");
  const raw = await secureGetItem(STORAGE_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  // O que ficou no aparelho é de antes dos centavos: `valor` está em reais (ex.: 55.9).
  return (parsed as TransacaoRecorrente[]).map((r) => ({ ...r, valor: reaisParaCentavos(r.valor) }));
}

export function limparRegrasDoAparelho(): void {
  if (typeof localStorage === "undefined") return;
  void import("./secure-storage").then(({ secureRemoveItem }) => secureRemoveItem(STORAGE_KEY));
}
