import { useMemo, useState } from "react";
import { FileText, Download } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useTransacoes } from "@/hooks/useTransacoes";
import { calcularResumoIRPF, detalheMensalIRPF } from "@/lib/irpf";
import { fmt, getMonthName } from "@/lib/format";

const ANO_ATUAL = new Date().getFullYear();
const ANOS = [ANO_ATUAL, ANO_ATUAL - 1, ANO_ATUAL - 2, ANO_ATUAL - 3];

function baixarCSV(filename: string, conteudo: string) {
  const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function IRPF() {
  const { data: transacoes = [] } = useTransacoes();
  const [anoBase, setAnoBase] = useState(ANO_ATUAL - 1);

  const resumo = useMemo(() => calcularResumoIRPF(transacoes, anoBase), [transacoes, anoBase]);
  const detalheMensal = useMemo(() => detalheMensalIRPF(transacoes, anoBase), [transacoes, anoBase]);
  const temDados = transacoes.some((t) => Number.parseInt(t.data.slice(0, 4), 10) === anoBase);

  function exportar() {
    const linhas = [
      `Relatório IRPF — Ano-base ${anoBase}`,
      "",
      "INDICADORES,VALOR",
      `Rendimentos tributáveis,${resumo.rendimentosTributaveis.toFixed(2)}`,
      `Rendimentos isentos,${resumo.rendimentosIsentos.toFixed(2)}`,
      `Doações,${resumo.doacoes.toFixed(2)}`,
      `Total pagamentos dedutíveis,${resumo.totalPagamentosDedutiveis.toFixed(2)}`,
      `Base de cálculo estimada,${resumo.baseCalculo.toFixed(2)}`,
      "",
      "PAGAMENTOS DEDUTÍVEIS POR CATEGORIA",
      "Categoria,Total",
      ...resumo.pagamentosDedutiveis.map((p) => `${p.categoria},${p.total.toFixed(2)}`),
      "",
      "DETALHE MENSAL",
      "Mês,Rendimentos,Pagamentos Dedutíveis",
      ...detalheMensal.map((l) => `${getMonthName(l.mes - 1)},${l.rendimentos.toFixed(2)},${l.pagamentosDedutiveis.toFixed(2)}`),
    ].join("\n");
    baixarCSV(`irpf_${anoBase}.csv`, linhas);
  }

  return (
    <div className="space-y-6 font-relatorio">
      <HeroCard
        variant="indigo-blue"
        label="Relatório IRPF"
        value={
          <>
            Ano-base <span className="font-mono">{anoBase}</span>
            <span className="ml-3 text-base font-medium text-white/85">
              Base de cálculo {fmt(resumo.baseCalculo)}
            </span>
          </>
        }
        badges={[
          <>Tributáveis: <strong>{fmt(resumo.rendimentosTributaveis)}</strong></>,
          <>Isentos: <strong>{fmt(resumo.rendimentosIsentos)}</strong></>,
          <>Dedutíveis: <strong>{fmt(resumo.totalPagamentosDedutiveis)}</strong></>,
        ]}
        action={
          <div className="flex items-center gap-2">
            <Select value={String(anoBase)} onValueChange={(v) => setAnoBase(Number(v))}>
              <SelectTrigger className="w-28 bg-white/15 text-white border-white/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ANOS.map((a) => (
                  <SelectItem key={a} value={String(a)}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              onClick={exportar}
              className="bg-white/20 hover:bg-white/30 text-white border-white/10"
            >
              <Download className="mr-1.5 h-4 w-4" />
              CSV
            </Button>
          </div>
        }
      />

      {!temDados ? (
        <EmptyState
          icon={FileText}
          title={`Sem dados para ${anoBase}`}
          description="Selecione outro ano-base ou cadastre transações deste período em Movimentações."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold mb-3">Rendimentos isentos e não-tributáveis</h3>
              <p className="text-3xl font-bold font-mono-numbers text-emerald-600">
                {fmt(resumo.rendimentosIsentos)}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Originados das categorias <Badge variant="outline">Investimentos</Badge>.
                Use na ficha "Rendimentos Isentos e Não Tributáveis" do programa da Receita.
              </p>
            </div>

            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold mb-3">Doações do exercício</h3>
              <p className="text-3xl font-bold font-mono-numbers text-amber-600">
                {fmt(resumo.doacoes)}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Detectadas em despesas <Badge variant="outline">Outros</Badge> com a palavra "doação" na descrição.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card overflow-hidden">
            <div className="p-4 border-b">
              <h3 className="font-semibold">Pagamentos efetuados (dedutíveis)</h3>
              <p className="text-sm text-muted-foreground">
                Total considerado: <strong>{fmt(resumo.totalPagamentosDedutiveis)}</strong>
              </p>
            </div>
            {resumo.pagamentosDedutiveis.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Nenhum pagamento dedutível identificado em Saúde ou Educação.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left">
                  <tr>
                    <th className="p-3 font-medium">Categoria</th>
                    <th className="p-3 font-medium text-right">Total no ano</th>
                  </tr>
                </thead>
                <tbody>
                  {resumo.pagamentosDedutiveis.map((p) => (
                    <tr key={p.categoria} className="border-t">
                      <td className="p-3">
                        <Badge>{p.categoria}</Badge>
                      </td>
                      <td className="p-3 text-right font-mono-numbers">{fmt(p.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="rounded-xl border bg-card overflow-hidden">
            <div className="p-4 border-b">
              <h3 className="font-semibold">Detalhe mensal</h3>
              <p className="text-sm text-muted-foreground">Rendimentos tributáveis e pagamentos dedutíveis por mês.</p>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className="p-3 font-medium">Mês</th>
                  <th className="p-3 font-medium text-right">Rendimentos</th>
                  <th className="p-3 font-medium text-right">Pagamentos</th>
                </tr>
              </thead>
              <tbody>
                {detalheMensal.map((l) => (
                  <tr key={l.mes} className="border-t">
                    <td className="p-3">{getMonthName(l.mes - 1)}</td>
                    <td className="p-3 text-right font-mono-numbers text-emerald-600">
                      {l.rendimentos > 0 ? fmt(l.rendimentos) : "—"}
                    </td>
                    <td className="p-3 text-right font-mono-numbers text-rose-600">
                      {l.pagamentosDedutiveis > 0 ? fmt(l.pagamentosDedutiveis) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-muted-foreground">
            Este relatório é uma estimativa baseada na categorização das transações. Para o cálculo oficial do imposto,
            utilize sempre o programa da Receita Federal e a orientação de um contador.
          </p>
        </>
      )}
    </div>
  );
}
