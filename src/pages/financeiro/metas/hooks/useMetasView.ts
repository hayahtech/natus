import { useMemo } from "react";
import { addMonths, format } from "date-fns";
import { arredondar } from "@/lib/dinheiro";
import { useFiltroPessoa } from "@/hooks/usePessoas";
import { filtrarPorPessoa } from "@/lib/pessoa";
import { useMetas } from "@/hooks/useMetas";
import { useTransacoes } from "@/hooks/useTransacoes";
import { toView } from "../utils";

/** Metas no formato da tela (já filtradas por pessoa) + média de despesas que base a reserva. */
export function useMetasView() {
  const { data: metasDb = [], isLoading } = useMetas();
  const { filtro: filtroPessoa } = useFiltroPessoa();
  const metas = useMemo(() => filtrarPorPessoa(metasDb, filtroPessoa).map(toView), [metasDb, filtroPessoa]);
  const { data: transacoes = [] } = useTransacoes();
  // Média de despesas dos últimos 3 meses fechados (base da reserva de emergência)
  const averageMonthlyExpenses = useMemo(() => {
    const inicio = format(addMonths(new Date(), -3), "yyyy-MM-01");
    const fim = format(new Date(), "yyyy-MM-01");
    const total = transacoes
      .filter(t => t.tipo === "despesa" && t.data >= inicio && t.data < fim)
      .reduce((s, t) => s + Math.abs(t.valor), 0);
    return arredondar(total / 3);
  }, [transacoes]);
  return { metas, isLoading, averageMonthlyExpenses };
}
