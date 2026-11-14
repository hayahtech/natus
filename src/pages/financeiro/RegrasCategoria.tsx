import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Plus, Tag, Pencil, Trash2, Power, Sparkles, CheckCircle2 } from "lucide-react";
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
import { useRegrasCategoria } from "@/hooks/useRegrasCategoria";
import {
  OPERADORES,
  regraCategoriaSchema,
  type Operador,
  type RegraCategoria,
  type RegraCategoriaForm,
} from "@/lib/auto-categorizacao";
import { CATEGORIAS } from "@/lib/schemas";
import { toast } from "sonner";
import { mensagemAmigavel } from "@/lib/erros";
import { TOAST_FALHA_GRAVAR } from "@/lib/query-client";

function defaultValues(): RegraCategoriaForm {
  return {
    nome: "",
    campo: "descricao",
    operador: "contém",
    padrao: "",
    caseSensitive: false,
    categoriaDestino: "Alimentação",
    prioridade: 50,
    ativa: true,
  };
}

export default function RegrasCategoria() {
  const {
    regras, adicionar, atualizar, remover, alternarAtiva,
    calcularSugestoes, aplicarTodas,
  } = useRegrasCategoria();

  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<RegraCategoria | null>(null);

  const form = useForm<z.input<typeof regraCategoriaSchema>, unknown, RegraCategoriaForm>({
    resolver: zodResolver(regraCategoriaSchema),
    defaultValues: defaultValues(),
  });

  const sugestoes = useMemo(() => calcularSugestoes(), [calcularSugestoes]);
  const totalAtivas = regras.filter((r) => r.ativa).length;
  const totalAcertos = regras.reduce((s, r) => s + r.acertos, 0);

  function abrirNova() {
    setEditando(null);
    form.reset(defaultValues());
    setDialogAberto(true);
  }

  function abrirEdicao(r: RegraCategoria) {
    setEditando(r);
    form.reset({
      nome: r.nome,
      campo: r.campo,
      operador: r.operador,
      padrao: r.padrao,
      caseSensitive: r.caseSensitive,
      categoriaDestino: r.categoriaDestino,
      prioridade: r.prioridade,
      ativa: r.ativa,
    });
    setDialogAberto(true);
  }

  async function onSubmit(dados: RegraCategoriaForm) {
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

  async function aplicar() {
    try {
      const n = await aplicarTodas();
      if (n === 0) toast.info("Nada para recategorizar");
      else toast.success(`${n} transação(ões) recategorizada(s)`);
    } catch (e) {
      toast.error(mensagemAmigavel(e, "Não foi possível recategorizar"), { id: TOAST_FALHA_GRAVAR });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Regras de categoria</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Categorize suas transações automaticamente por palavra-chave</p>
      </div>
      <HeroCard
        variant="violet-purple"
        label="Auto-categorização"
        value={
          <>
            {regras.length} regra{regras.length === 1 ? "" : "s"}
            <span className="ml-3 text-base font-medium text-primary-foreground/85">
              ({totalAtivas} ativa{totalAtivas === 1 ? "" : "s"})
            </span>
          </>
        }
        badges={[
          <>Acertos acumulados: <strong>{totalAcertos}</strong></>,
          <>Sugestões pendentes: <strong>{sugestoes.length}</strong></>,
        ]}
        action={
          <div className="flex gap-2">
            {sugestoes.length > 0 && (
              <Button
                size="sm"
                onClick={aplicar}
                className="bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground border-primary-foreground/10"
              >
                <Sparkles className="mr-1.5 h-4 w-4" />
                Aplicar {sugestoes.length}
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
          icon={Tag}
          title="Sem regras de categorização"
          description={`Crie regras como "se descrição contém 'iFood' → categoria Alimentação" e aplique em lote no seu histórico de transações.`}
          action={{ label: "Criar primeira regra", onClick: abrirNova }}
        />
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr className="text-left">
                <th className="p-3 font-medium">Nome</th>
                <th className="p-3 font-medium">Condição</th>
                <th className="p-3 font-medium">Categoria</th>
                <th className="p-3 font-medium">Prioridade</th>
                <th className="p-3 font-medium">Acertos</th>
                <th className="p-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {[...regras]
                .sort((a, b) => b.prioridade - a.prioridade)
                .map((r) => (
                  <tr key={r.id} className="border-t hover:bg-muted/30">
                    <td className="p-3">
                      <div className="font-medium">{r.nome}</div>
                      {!r.ativa && <Badge variant="outline" className="mt-1">pausada</Badge>}
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">
                      {r.campo} {r.operador} <code className="rounded bg-muted px-1.5 py-0.5">{r.padrao}</code>
                      {r.caseSensitive && <Badge variant="outline" className="ml-2">case-sensitive</Badge>}
                    </td>
                    <td className="p-3">
                      <Badge>{r.categoriaDestino}</Badge>
                    </td>
                    <td className="p-3 font-mono text-xs">{r.prioridade}</td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1 text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {r.acertos}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => avisar(alternarAtiva(r.id))} title={r.ativa ? "Pausar" : "Reativar"}>
                        <Power className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => abrirEdicao(r)} title="Editar">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => avisar(remover(r.id))} title="Remover">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {sugestoes.length > 0 && (
        <div className="rounded-xl border bg-warning/10 p-4">
          <h3 className="font-semibold mb-2 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-warning" />
            {sugestoes.length} transação(ões) podem ser recategorizadas
          </h3>
          <p className="text-sm text-muted-foreground mb-3">
            Visualize as primeiras sugestões abaixo. Clique em "Aplicar" no topo para confirmar todas.
          </p>
          <ul className="space-y-1 text-sm">
            {sugestoes.slice(0, 5).map((s) => (
              <li key={s.id} className="flex justify-between rounded bg-card/50 p-2">
                <span>tx <code>{s.id}</code></span>
                <span>
                  <Badge variant="outline">{s.categoriaAtual}</Badge>
                  <span className="mx-2">→</span>
                  <Badge>{s.categoriaSugerida}</Badge>
                </span>
              </li>
            ))}
            {sugestoes.length > 5 && (
              <li className="text-xs text-muted-foreground text-center pt-1">
                +{sugestoes.length - 5} outras…
              </li>
            )}
          </ul>
        </div>
      )}

      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar regra" : "Nova regra de categorização"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="nome">Nome da regra</Label>
              <Input id="nome" placeholder="Ex: iFood vira Alimentação" {...form.register("nome")} />
              {form.formState.errors.nome && (
                <p className="text-xs text-destructive mt-1">{form.formState.errors.nome.message}</p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Campo</Label>
                <Select
                  value={form.watch("campo")}
                  onValueChange={(v) => form.setValue("campo", v as "descricao" | "conta")}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="descricao">Descrição</SelectItem>
                    <SelectItem value="conta">Conta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Operador</Label>
                <Select
                  value={form.watch("operador")}
                  onValueChange={(v) => form.setValue("operador", v as Operador)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OPERADORES.map((o) => (
                      <SelectItem key={o} value={o}>{o}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="prioridade">Prioridade</Label>
                <Input
                  id="prioridade"
                  type="number"
                  min={0}
                  max={100}
                  {...form.register("prioridade", { valueAsNumber: true })}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="padrao">Padrão</Label>
              <Input id="padrao" placeholder="Ex: ifood" {...form.register("padrao")} />
              {form.formState.errors.padrao && (
                <p className="text-xs text-destructive mt-1">{form.formState.errors.padrao.message}</p>
              )}
            </div>

            <div>
              <Label>Categoria de destino</Label>
              <Select
                value={form.watch("categoriaDestino")}
                onValueChange={(v) => form.setValue("categoriaDestino", v as (typeof CATEGORIAS)[number])}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIAS.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center justify-between rounded-lg border p-3">
                <Label className="text-sm">Case-sensitive</Label>
                <Switch
                  checked={form.watch("caseSensitive")}
                  onCheckedChange={(v) => form.setValue("caseSensitive", v)}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <Label className="text-sm">Ativa</Label>
                <Switch
                  checked={form.watch("ativa")}
                  onCheckedChange={(v) => form.setValue("ativa", v)}
                />
              </div>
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
