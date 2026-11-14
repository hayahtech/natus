// Única fronteira entre o banco (reais, numeric(14,2)) e o app (centavos inteiros).
import { centavosParaReais, reaisParaCentavos } from "@/lib/dinheiro";
import type { Transacao } from "@/types/financeiro";
import type { Conta } from "@/types/financeiro";
import type { MetaFinanceira, AporteMeta } from "@/types/financeiro";
import type { Database } from "@/integrations/supabase/types";

type ContaUpdate = Database["public"]["Tables"]["natus_contas"]["Update"];
type TransacaoUpdate = Database["public"]["Tables"]["natus_transacoes"]["Update"];
type MetaUpdate = Database["public"]["Tables"]["natus_metas_financeiras"]["Update"];

// ── DB row types (snake_case) ────────────────────────────────────

interface ContaRow {
  id: string;
  user_id: string;
  banco: string;
  nome: string;
  tipo: string;
  saldo: number;
  cor: string;
  letra: string;
  ultima_sync: string;
  ativa: boolean;
  pessoa_id?: string | null;
}

interface TransacaoRow {
  id: string;
  user_id: string;
  data: string;
  descricao: string;
  categoria: string;
  conta: string;
  tipo: string;
  valor: number;
  status: string;
  observacao: string | null;
  pessoa_id?: string | null;
}

interface MetaRow {
  id: string;
  user_id: string;
  nome: string;
  emoji: string;
  categoria: string;
  valor_alvo: number;
  valor_atual: number;
  data_alvo: string;
  prioridade: string;
  cor: string;
  instrumento: string;
  aporte_mensal: number;
  observacao: string | null;
  status: string;
  natus_aportes_meta?: AporteRow[];
  pessoa_id?: string | null;
}

interface AporteRow {
  id: string;
  meta_id: string;
  data: string;
  valor: number;
  instrumento: string;
  observacao: string | null;
}

// ── Row → App ────────────────────────────────────────────────────

export function contaFromRow(r: ContaRow): Conta {
  return {
    id: r.id,
    banco: r.banco,
    nome: r.nome,
    tipo: r.tipo as Conta["tipo"],
    saldo: reaisParaCentavos(r.saldo),
    cor: r.cor,
    letra: r.letra,
    ultimaSync: r.ultima_sync,
    ativa: r.ativa,
    pessoaId: r.pessoa_id ?? null,
  };
}

export function transacaoFromRow(r: TransacaoRow): Transacao {
  return {
    id: r.id,
    data: r.data,
    descricao: r.descricao,
    categoria: r.categoria,
    conta: r.conta,
    tipo: r.tipo as Transacao["tipo"],
    valor: reaisParaCentavos(r.valor),
    status: r.status as Transacao["status"],
    observacao: r.observacao ?? undefined,
    pessoaId: r.pessoa_id ?? null,
  };
}

export function aporteFromRow(r: AporteRow): AporteMeta {
  return {
    id: r.id,
    data: r.data,
    valor: reaisParaCentavos(r.valor),
    instrumento: r.instrumento,
    observacao: r.observacao ?? undefined,
  };
}

export function metaFromRow(r: MetaRow): MetaFinanceira {
  return {
    id: r.id,
    nome: r.nome,
    emoji: r.emoji,
    categoria: r.categoria,
    valorAlvo: reaisParaCentavos(r.valor_alvo),
    valorAtual: reaisParaCentavos(r.valor_atual),
    dataAlvo: r.data_alvo,
    prioridade: r.prioridade as MetaFinanceira["prioridade"],
    cor: r.cor,
    instrumento: r.instrumento,
    aporteMensal: reaisParaCentavos(r.aporte_mensal),
    observacao: r.observacao ?? undefined,
    aportes: (r.natus_aportes_meta ?? []).map(aporteFromRow),
    status: r.status as MetaFinanceira["status"],
    pessoaId: r.pessoa_id ?? null,
  };
}

// ── App → DB insert/update ───────────────────────────────────────

export function contaToRow(c: Omit<Conta, "id">) {
  return {
    banco: c.banco,
    nome: c.nome,
    tipo: c.tipo,
    saldo: centavosParaReais(c.saldo),
    cor: c.cor,
    letra: c.letra,
    ultima_sync: c.ultimaSync,
    ativa: c.ativa,
    pessoa_id: c.pessoaId ?? null,
  };
}

export function contaPartialToRow(c: Partial<Conta>): ContaUpdate {
  const row: ContaUpdate = {};
  if (c.banco !== undefined) row.banco = c.banco;
  if (c.nome !== undefined) row.nome = c.nome;
  if (c.tipo !== undefined) row.tipo = c.tipo;
  if (c.saldo !== undefined) row.saldo = centavosParaReais(c.saldo);
  if (c.cor !== undefined) row.cor = c.cor;
  if (c.letra !== undefined) row.letra = c.letra;
  if (c.ultimaSync !== undefined) row.ultima_sync = c.ultimaSync;
  if (c.ativa !== undefined) row.ativa = c.ativa;
  if (c.pessoaId !== undefined) row.pessoa_id = c.pessoaId;
  return row;
}

export function transacaoToRow(t: Omit<Transacao, "id">) {
  return {
    data: t.data,
    descricao: t.descricao,
    categoria: t.categoria,
    conta: t.conta,
    tipo: t.tipo,
    valor: centavosParaReais(t.valor),
    status: t.status,
    observacao: t.observacao ?? null,
    pessoa_id: t.pessoaId ?? null,
  };
}

export function transacaoPartialToRow(t: Partial<Transacao>): TransacaoUpdate {
  const row: TransacaoUpdate = {};
  if (t.data !== undefined) row.data = t.data;
  if (t.descricao !== undefined) row.descricao = t.descricao;
  if (t.categoria !== undefined) row.categoria = t.categoria;
  if (t.conta !== undefined) row.conta = t.conta;
  if (t.tipo !== undefined) row.tipo = t.tipo;
  if (t.valor !== undefined) row.valor = centavosParaReais(t.valor);
  if (t.status !== undefined) row.status = t.status;
  if (t.observacao !== undefined) row.observacao = t.observacao;
  if (t.pessoaId !== undefined) row.pessoa_id = t.pessoaId;
  return row;
}

export function metaToRow(m: Omit<MetaFinanceira, "id" | "aportes">) {
  return {
    nome: m.nome,
    emoji: m.emoji,
    categoria: m.categoria,
    valor_alvo: centavosParaReais(m.valorAlvo),
    valor_atual: centavosParaReais(m.valorAtual),
    data_alvo: m.dataAlvo,
    prioridade: m.prioridade,
    cor: m.cor,
    instrumento: m.instrumento,
    aporte_mensal: centavosParaReais(m.aporteMensal),
    observacao: m.observacao ?? null,
    status: m.status,
    pessoa_id: m.pessoaId ?? null,
  };
}

export function metaPartialToRow(m: Partial<MetaFinanceira>): MetaUpdate {
  const row: MetaUpdate = {};
  if (m.nome !== undefined) row.nome = m.nome;
  if (m.emoji !== undefined) row.emoji = m.emoji;
  if (m.categoria !== undefined) row.categoria = m.categoria;
  if (m.valorAlvo !== undefined) row.valor_alvo = centavosParaReais(m.valorAlvo);
  if (m.valorAtual !== undefined) row.valor_atual = centavosParaReais(m.valorAtual);
  if (m.dataAlvo !== undefined) row.data_alvo = m.dataAlvo;
  if (m.prioridade !== undefined) row.prioridade = m.prioridade;
  if (m.cor !== undefined) row.cor = m.cor;
  if (m.instrumento !== undefined) row.instrumento = m.instrumento;
  if (m.aporteMensal !== undefined) row.aporte_mensal = centavosParaReais(m.aporteMensal);
  if (m.observacao !== undefined) row.observacao = m.observacao;
  if (m.status !== undefined) row.status = m.status;
  if (m.pessoaId !== undefined) row.pessoa_id = m.pessoaId;
  return row;
}
