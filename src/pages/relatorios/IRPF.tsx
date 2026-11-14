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
import { centavosParaReais } from "@/lib/dinheiro";

/** Centavos → "1234,56" para o CSV. */
const csvValor = (c: number) => centavosParaReais(c).toFixed(2).replace(".", ",");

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
      `Rendimentos tributáveis,"${csvValor(resumo.rendimentosTributaveis)}"`,
      `Rendimentos isentos,"${csvValor(resumo.rendimentosIsentos)}"`,
      `Doações,"${csvValor(resumo.doacoes)}"`,
      `Total pagamentos dedutíveis,"${csvValor(resumo.totalPagamentosDedutiveis)}"`,
      `Base de cálculo estimada,"${csvValor(resumo.baseCalculo)}"`,
      "",
      "PAGAMENTOS DEDUTÍVEIS POR CATEGORIA",
      "Categoria,Total",
      ...resumo.pagamentosDedutiveis.map((p) => `${p.categoria},"${csvValor(p.total)}"`),
      "",
      "DETALHE MENSAL",
      "Mês,Rendimentos,Pagamentos Dedutíveis",
      ...detalheMensal.map((l) => `${getMonthName(l.mes - 1)},"${csvValor(l.rendimentos)}","${csvValor(l.pagamentosDedutiveis)}"`),
    ].join("\n");
    baixarCSV(`irpf_${anoBase}.csv`, linhas);
  }

  return (
    <div className="space-y-6 font-relatorio">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Relatório IRPF</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Resumo do ano-base para a declaração do Imposto de Renda</p>
      </div>
      <HeroCard
        variant="indigo-blue"
        label="Relatório IRPF"
        value={
          <>
            Ano-base <span className="font-mono">{anoBase}</span>
            <span className="ml-3 text-base font-medium text-primary-foreground/85">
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
              <SelectTrigger aria-label="Ano-base" className="w-28 bg-primary-foreground/15 text-primary-foreground border-primary-foreground/20">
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
              className="bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground border-primary-foreground/10"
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
              <p className="text-3xl font-bold font-mono-numbers text-success">
                {fmt(resumo.rendimentosIsentos)}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Originados das categorias <Badge variant="outline">Investimentos</Badge>.
                Use na ficha "Rendimentos Isentos e Não Tributáveis" do programa da Receita.
              </p>
            </div>

            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold mb-3">Doações do exercício</h3>
              <p className="text-3xl font-bold font-mono-numbers text-warning">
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
                    <td className="p-3 text-right font-mono-numbers text-success">
                      {l.rendimentos > 0 ? fmt(l.rendimentos) : "—"}
                    </td>
                    <td className="p-3 text-right font-mono-numbers text-destructive">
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
