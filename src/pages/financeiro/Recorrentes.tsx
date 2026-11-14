import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Plus, Repeat, Pencil, Trash2, Power, CalendarClock, PlayCircle } from "lucide-react";
import { HeroCard } from "@/components/HeroCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useRecorrentes } from "@/hooks/useRecorrentes";
import { useCreateTransacoesLote } from "@/hooks/useTransacoes";
import {
  FREQUENCIAS,
  recorrenteSchema,
  type Frequencia,
  type RecorrenteForm,
  type TransacaoRecorrente,
  proximaData,
} from "@/lib/recorrentes";
import { CATEGORIAS } from "@/lib/schemas";
import { useContas } from "@/hooks/useContas";
import { arredondar, lerCentavosOuZero, centavosParaCampo } from "@/lib/dinheiro";
import { fmt, formatDate } from "@/lib/format";
import { toast } from "sonner";
import { mensagemAmigavel } from "@/lib/erros";
import { TOAST_FALHA_GRAVAR } from "@/lib/query-client";

const FREQ_LABEL: Record<Frequencia, string> = {
  semanal: "Semanal",
  quinzenal: "Quinzenal",
  mensal: "Mensal",
  bimestral: "Bimestral",
  trimestral: "Trimestral",
  anual: "Anual",
};

function defaultValues(conta: string): RecorrenteForm {
  return {
    descricao: "",
    valor: 0,
    tipo: "despesa",
    categoria: "Assinaturas",
    conta,
    status: "confirmada",
    frequencia: "mensal",
    dataInicio: new Date().toISOString().slice(0, 10),
    ativa: true,
  };
}

export default function Recorrentes() {
  const {
    regras, adicionar, atualizar, remover, alternarAtiva,
    previewOcorrencias, marcarGerada,
  } = useRecorrentes();
  const criarLote = useCreateTransacoesLote();
  const { data: contas = [] } = useContas();
  const nomesContas = useMemo(() => contas.filter((c) => c.ativa).map((c) => c.nome), [contas]);

  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<TransacaoRecorrente | null>(null);
  const [valorTxt, setValorTxt] = useState("");

  const form = useForm<z.input<typeof recorrenteSchema>, unknown, RecorrenteForm>({
    resolver: zodResolver(recorrenteSchema),
    defaultValues: defaultValues(""),
  });

  const ocorrenciasPendentes = useMemo(() => previewOcorrencias(), [previewOcorrencias]);

  const totalAtivas = regras.filter((r) => r.ativa).length;
  const valorMensalEstimado = useMemo(() => {
    return regras.filter((r) => r.ativa).reduce((s, r) => {
      const peso: Record<Frequencia, number> = {
        semanal: 4.33, quinzenal: 2.16, mensal: 1,
        bimestral: 0.5, trimestral: 0.33, anual: 1 / 12,
      };
      const sinal = r.tipo === "receita" ? 1 : -1;
      return s + sinal * arredondar(r.valor * peso[r.frequencia]);
    }, 0);
  }, [regras]);

  function abrirNova() {
    setEditando(null);
    form.reset(defaultValues(nomesContas[0] ?? ""));
    setValorTxt("");
    setDialogAberto(true);
  }

  function abrirEdicao(r: TransacaoRecorrente) {
    setEditando(r);
    setValorTxt(centavosParaCampo(r.valor));
    form.reset({
      descricao: r.descricao,
      valor: r.valor,
      tipo: r.tipo,
      categoria: r.categoria,
      conta: r.conta,
      status: r.status,
      observacao: r.observacao,
      frequencia: r.frequencia,
      diaDoMes: r.diaDoMes,
      diaDaSemana: r.diaDaSemana,
      dataInicio: r.dataInicio,
      dataFim: r.dataFim,
      ativa: r.ativa,
    });
    setDialogAberto(true);
  }

  async function onSubmit(dados: RecorrenteForm) {
    try {
      if (editando) {
        await atualizar(editando.id, dados);
        toast.success("Regra atualizada");
      } else {
        await adicionar(dados);
        toast.success("Regra criada");
      }
      setDialogAberto(false);
    } catch (e) {
      toast.error(mensagemAmigavel(e, "Não foi possível salvar a regra"), { id: TOAST_FALHA_GRAVAR });
    }
  }

  /** Mostra o erro de uma gravação que falhou (a tela não muda sozinha: os dados vêm do banco). */
  function avisar(acao: Promise<unknown>) {
    acao.catch((e) => toast.error(mensagemAmigavel(e, "Não foi possível salvar"), { id: TOAST_FALHA_GRAVAR }));
  }

  async function lancarPendentes() {
    if (!ocorrenciasPendentes.length) {
      toast.info("Nenhuma ocorrência pendente");
      return;
    }
    // Última data gerada por regra — só é marcada depois que o banco confirmou a gravação.
    const porRegra = new Map<string, string>();
    ocorrenciasPendentes.forEach(({ regraId, transacao }) => porRegra.set(regraId, transacao.data));
    try {
      const gravadas = await criarLote.mutateAsync(ocorrenciasPendentes.map((o) => o.transacao));
      for (const [regraId, data] of porRegra) await marcarGerada(regraId, data);
      toast.success(`${gravadas} lançamento(s) gerados`);
    } catch (e) {
      toast.error(mensagemAmigavel(e, "Não foi possível gerar os lançamentos"), { id: TOAST_FALHA_GRAVAR });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Recorrentes</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Receitas e despesas que se repetem, com lançamento automático</p>
      </div>
      <HeroCard
        variant="blue-violet"
        label="Transações recorrentes"
        value={
          <>
            {regras.length} regra{regras.length === 1 ? "" : "s"}
            <span className="ml-3 text-base font-medium text-primary-foreground/85">
              ({totalAtivas} ativa{totalAtivas === 1 ? "" : "s"})
            </span>
          </>
        }
        badges={[
          <>Estimativa mensal: <strong>{fmt(valorMensalEstimado)}</strong></>,
          <>Pendentes para lançar: <strong>{ocorrenciasPendentes.length}</strong></>,
        ]}
        action={
          <div className="flex gap-2">
            {ocorrenciasPendentes.length > 0 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={lancarPendentes}
                className="bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground border-primary-foreground/10"
              >
                <PlayCircle className="mr-1.5 h-4 w-4" />
                Lançar pendentes
              </Button>
            )}
            <Button
              size="sm"
              onClick={abrirNova}
              className="bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground border-primary-foreground/10"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Nova regra
            </Button>
          </div>
        }
      />

      {regras.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="Nenhuma regra recorrente"
          description="Cadastre assinaturas, salário, aluguel ou qualquer outra movimentação que se repete em ciclos regulares."
          action={{ label: "Criar primeira regra", onClick: abrirNova }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {regras.map((r) => {
            const prox = r.ativa ? proximaData(r) : null;
            return (
              <div
                key={r.id}
                className="group rounded-xl border bg-card p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold truncate">{r.descricao}</h3>
                      <Badge variant={r.tipo === "receita" ? "default" : "secondary"}>
                        {r.tipo}
                      </Badge>
                      {!r.ativa && <Badge variant="outline">pausada</Badge>}
                    </div>
                    <p className="text-2xl font-bold mt-1 font-mono-numbers">
                      <span className={r.tipo === "receita" ? "text-success" : "text-destructive"}>
                        {r.tipo === "receita" ? "+" : "−"}{fmt(r.valor)}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" onClick={() => avisar(alternarAtiva(r.id))} title={r.ativa ? "Pausar" : "Reativar"}>
                      <Power className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => abrirEdicao(r)} title="Editar">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => avisar(remover(r.id))} title="Remover">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Frequência</span>
                    <span className="font-medium text-foreground">{FREQ_LABEL[r.frequencia]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Categoria</span>
                    <span>{r.categoria}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Conta</span>
                    <span>{r.conta}</span>
                  </div>
                  {prox && (
                    <div className="flex justify-between items-center pt-2 mt-2 border-t">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" /> Próxima
                      </span>
                      <span className="font-medium text-foreground">
                        {formatDate(prox.toISOString().slice(0, 10))}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar regra recorrente" : "Nova regra recorrente"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="descricao">Descrição</Label>
              <Input id="descricao" {...form.register("descricao")} />
              {form.formState.errors.descricao && (
                <p className="text-xs text-destructive mt-1">{form.formState.errors.descricao.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="valor">Valor (R$)</Label>
                <Input
                  id="valor"
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={valorTxt}
                  onChange={(e) => {
                    setValorTxt(e.target.value);
                    form.setValue("valor", lerCentavosOuZero(e.target.value), { shouldValidate: form.formState.isSubmitted });
                  }}
                />
                {form.formState.errors.valor && (
                  <p className="text-xs text-destructive mt-1">Informe um valor maior que zero</p>
                )}
              </div>
              <div>
                <Label>Tipo</Label>
                <Select
                  value={form.watch("tipo")}
                  onValueChange={(v) => form.setValue("tipo", v as "receita" | "despesa")}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="despesa">Despesa</SelectItem>
                    <SelectItem value="receita">Receita</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Categoria</Label>
                <Select
                  value={form.watch("categoria")}
                  onValueChange={(v) => form.setValue("categoria", v as (typeof CATEGORIAS)[number])}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIAS.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Conta</Label>
                <Select
                  value={form.watch("conta")}
                  onValueChange={(v) => form.setValue("conta", v)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {nomesContas.length === 0 && (
                      <SelectItem value="__sem_conta__" disabled>Cadastre uma conta em Contas</SelectItem>
                    )}
                    {nomesContas.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.conta && (
                  <p className="text-xs text-destructive mt-1">Escolha a conta</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Frequência</Label>
                <Select
                  value={form.watch("frequencia")}
                  onValueChange={(v) => form.setValue("frequencia", v as Frequencia)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FREQUENCIAS.map((f) => (
                      <SelectItem key={f} value={f}>{FREQ_LABEL[f]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="dataInicio">Data de início</Label>
                <Input id="dataInicio" type="date" {...form.register("dataInicio")} />
              </div>
            </div>

            <div>
              <Label htmlFor="dataFim">Data de término (opcional)</Label>
              <Input id="dataFim" type="date" {...form.register("dataFim")} />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label className="text-sm">Regra ativa</Label>
                <p className="text-xs text-muted-foreground">Quando desligada, não gera novas ocorrências.</p>
              </div>
              <Switch
                checked={form.watch("ativa")}
                onCheckedChange={(v) => form.setValue("ativa", v)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogAberto(false)}>
                Cancelar
              </Button>
              <Button type="submit">{editando ? "Salvar" : "Criar regra"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
