import { supabase } from "@/lib/supabase";
import type { Transacao, FiltroTransacoes } from "@/stores/transacaoStore";
import { transacaoFromRow, transacaoToRow, transacaoPartialToRow } from "./mappers";

export const transacoesApi = {
  listar: async (filtros?: Partial<FiltroTransacoes>): Promise<Transacao[]> => {
    let q = supabase.from("natus_transacoes").select("*").order("data", { ascending: false });

    if (filtros?.tipo && filtros.tipo !== "todas") q = q.eq("tipo", filtros.tipo);
    if (filtros?.categoria) q = q.eq("categoria", filtros.categoria);
    if (filtros?.conta) q = q.eq("conta", filtros.conta);
    if (filtros?.status && filtros.status !== "todas") q = q.eq("status", filtros.status);
    if (filtros?.dataInicio) q = q.gte("data", filtros.dataInicio);
    if (filtros?.dataFim) q = q.lte("data", filtros.dataFim);
    if (filtros?.valorMin != null) q = q.gte("valor", filtros.valorMin);
    if (filtros?.valorMax != null) q = q.lte("valor", filtros.valorMax);
    if (filtros?.busca) q = q.ilike("descricao", `%${filtros.busca}%`);

    const { data, error } = await q;
    if (error) throw new Error(`[transacoes.listar] ${error.message}`);
    return (data ?? []).map(transacaoFromRow);
  },

  buscarPorId: async (id: string): Promise<Transacao | null> => {
    const { data, error } = await supabase
      .from("natus_transacoes")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`[transacoes.buscarPorId] ${error.message}`);
    return data ? transacaoFromRow(data) : null;
  },

  criar: async (dados: Omit<Transacao, "id">): Promise<Transacao> => {
    const { data, error } = await supabase
      .from("natus_transacoes")
      .insert([transacaoToRow(dados)])
      .select()
      .single();
    if (error) throw new Error(`[transacoes.criar] ${error.message}`);
    return transacaoFromRow(data);
  },

  atualizar: async (id: string, dados: Partial<Omit<Transacao, "id">>): Promise<Transacao> => {
    const { data, error } = await supabase
      .from("natus_transacoes")
      .update(transacaoPartialToRow(dados))
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(`[transacoes.atualizar] ${error.message}`);
    return transacaoFromRow(data);
  },

  remover: async (id: string): Promise<void> => {
    const { error } = await supabase.from("natus_transacoes").delete().eq("id", id);
    if (error) throw new Error(`[transacoes.remover] ${error.message}`);
  },

  resumoMes: async (mes: string): Promise<{ receitas: number; despesas: number; saldo: number }> => {
    const [ano, m] = mes.split("-");
    const inicio = `${ano}-${m}-01`;
    const fim = `${ano}-${m}-31`;

    const { data, error } = await supabase
      .from("natus_transacoes")
      .select("tipo, valor")
      .gte("data", inicio)
      .lte("data", fim);
    if (error) throw new Error(`[transacoes.resumoMes] ${error.message}`);

    const receitas = (data ?? []).filter(t => t.tipo === "receita").reduce((s, t) => s + Number(t.valor), 0);
    const despesas = (data ?? []).filter(t => t.tipo === "despesa").reduce((s, t) => s + Number(t.valor), 0);
    return { receitas, despesas, saldo: receitas - despesas };
  },

  gastosPorCategoria: async (dataInicio: string, dataFim: string): Promise<Record<string, number>> => {
    const { data, error } = await supabase
      .from("natus_transacoes")
      .select("categoria, valor")
      .eq("tipo", "despesa")
      .gte("data", dataInicio)
      .lte("data", dataFim);
    if (error) throw new Error(`[transacoes.gastosPorCategoria] ${error.message}`);

    return (data ?? []).reduce((acc, t) => {
      acc[t.categoria] = (acc[t.categoria] ?? 0) + Number(t.valor);
      return acc;
    }, {} as Record<string, number>);
  },
};
