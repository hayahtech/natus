import { supabase } from "@/lib/supabase";
import type { Conta } from "@/stores/contaStore";
import { contaFromRow, contaToRow, contaPartialToRow } from "./mappers";

export const contasApi = {
  listar: async (): Promise<Conta[]> => {
    const { data, error } = await supabase
      .from("natus_contas")
      .select("*")
      .order("banco", { ascending: true });
    if (error) throw new Error(`[contas.listar] ${error.message}`);
    return (data ?? []).map(contaFromRow);
  },

  listarAtivas: async (): Promise<Conta[]> => {
    const { data, error } = await supabase
      .from("natus_contas")
      .select("*")
      .eq("ativa", true)
      .order("banco", { ascending: true });
    if (error) throw new Error(`[contas.listarAtivas] ${error.message}`);
    return (data ?? []).map(contaFromRow);
  },

  criar: async (dados: Omit<Conta, "id">): Promise<Conta> => {
    const { data, error } = await supabase
      .from("natus_contas")
      .insert([contaToRow(dados)])
      .select()
      .single();
    if (error) throw new Error(`[contas.criar] ${error.message}`);
    return contaFromRow(data);
  },

  atualizar: async (id: string, dados: Partial<Omit<Conta, "id">>): Promise<Conta> => {
    const { data, error } = await supabase
      .from("natus_contas")
      .update(contaPartialToRow(dados))
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(`[contas.atualizar] ${error.message}`);
    return contaFromRow(data);
  },

  remover: async (id: string): Promise<void> => {
    const { error } = await supabase.from("natus_contas").delete().eq("id", id);
    if (error) throw new Error(`[contas.remover] ${error.message}`);
  },

  saldoTotal: async (): Promise<number> => {
    const { data, error } = await supabase
      .from("natus_contas")
      .select("saldo")
      .eq("ativa", true);
    if (error) throw new Error(`[contas.saldoTotal] ${error.message}`);
    return (data ?? []).reduce((s, c) => s + Number(c.saldo), 0);
  },
};
