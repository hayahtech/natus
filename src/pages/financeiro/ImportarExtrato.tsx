import { useCallback, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Upload, FileSpreadsheet, File as FileIcon, X, CheckCircle2, AlertCircle,
  CreditCard, Building2, TrendingUp, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { mensagemAmigavel } from "@/lib/erros";
import { TOAST_FALHA_GRAVAR } from "@/lib/query-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import VisualizadorNotaCorretagem from "@/components/VisualizadorNotaCorretagem";
import { parseCSV, parseHTML, parsePDFText } from "@/lib/parseNotaCorretagem";
import type { OperacaoBolsaForm } from "@/lib/schemas";
import { decodificar, lerExtrato, paraTransacoes, separarDuplicadas, type LancamentoExtrato } from "@/lib/extrato";
import { fmt, formatDate } from "@/lib/format";
import { useContas } from "@/hooks/useContas";
import { useRegrasCategoria } from "@/hooks/useRegrasCategoria";
import { useCreateTransacoesLote, useTransacoes } from "@/hooks/useTransacoes";
import type { Transacao } from "@/types/financeiro";

type DocType = "extrato" | "fatura" | "nota_corretagem";

interface Arquivo {
  id: string;
  nome: string;
  tamanho: number;
  status: "lendo" | "pronto" | "erro";
  erro?: string;
  avisos: string[];
  /** Extrato e fatura */
  lancamentos: LancamentoExtrato[];
  /** Nota de corretagem */
  operacoes?: OperacaoBolsaForm[];
  dataOperacao?: string;
}

const TIPOS: Array<{ id: DocType; rotulo: string; icone: typeof Building2; aceita: string; formatos: string[] }> = [
  { id: "extrato", rotulo: "Extrato bancário", icone: Building2, aceita: ".ofx,.qfx,.csv", formatos: ["OFX", "CSV"] },
  { id: "fatura", rotulo: "Fatura de cartão", icone: CreditCard, aceita: ".ofx,.qfx,.csv", formatos: ["OFX", "CSV"] },
  { id: "nota_corretagem", rotulo: "Nota de corretagem", icone: TrendingUp, aceita: ".csv,.txt,.html,.htm", formatos: ["CSV", "TXT", "HTML"] },
];

const CORRETORAS = [
  "BTG Pactual", "XP Investimentos", "Itaú Corretora", "Bradesco Corretora",
  "Clear", "Avenue", "Inter Invest", "Nu Invest", "Outra",
];

const TAMANHO_MAXIMO = 20 * 1024 * 1024; // 20 MB
const LINHAS_PREVIA = 50;

function tamanhoLegivel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extensao(nome: string) {
  return nome.split(".").pop()?.toLowerCase() ?? "";
}

/** Operações da nota viram lançamentos: compra é saída de dinheiro, venda é entrada. */
function operacoesParaTransacoes(
  operacoes: OperacaoBolsaForm[], conta: string, corretora: string, dataPadrao: string,
): Array<Omit<Transacao, "id">> {
  return operacoes.map((op) => ({
    data: op.data || dataPadrao,
    descricao: `${op.tipo === "compra" ? "Compra" : "Venda"} ${op.quantidade} ${op.ativo} (${corretora})`.slice(0, 100),
    categoria: "Investimentos",
    conta,
    tipo: op.tipo === "compra" ? "despesa" : "receita",
    valor: op.valor,
    status: "confirmada",
    pessoaId: null,
  }));
}

export default function ImportarExtrato() {
  const [docType, setDocType] = useState<DocType>("extrato");
  const [conta, setConta] = useState("");
  const [corretora, setCorretora] = useState("");
  const [arquivos, setArquivos] = useState<Arquivo[]>([]);
  const [arrastando, setArrastando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: contas = [] } = useContas();
  const { data: existentes = [] } = useTransacoes();
  const { regras } = useRegrasCategoria();
  const criarLote = useCreateTransacoesLote();

  const nomesContas = useMemo(() => contas.filter((c) => c.ativa).map((c) => c.nome), [contas]);
  const tipo = TIPOS.find((t) => t.id === docType)!;
  const ehNota = docType === "nota_corretagem";
  const hoje = new Date().toISOString().slice(0, 10);

  const trocarTipo = (t: DocType) => {
    setDocType(t);
    setArquivos([]); // o mesmo arquivo é lido de forma diferente em cada tipo
  };

  const lerArquivos = useCallback(async (lista: FileList | null) => {
    if (!lista) return;
    const aceitos = tipo.aceita.split(",").map((e) => e.slice(1));

    for (const file of Array.from(lista)) {
      const id = `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const base: Arquivo = { id, nome: file.name, tamanho: file.size, status: "lendo", avisos: [], lancamentos: [] };

      if (!aceitos.includes(extensao(file.name))) {
        setArquivos((p) => [...p, { ...base, status: "erro", erro: `Formato não lido aqui. Use ${tipo.formatos.join(" ou ")}.` }]);
        continue;
      }
      if (file.size > TAMANHO_MAXIMO) {
        setArquivos((p) => [...p, { ...base, status: "erro", erro: "Arquivo maior que 20 MB." }]);
        continue;
      }

      setArquivos((p) => [...p, base]);
      try {
        const texto = decodificar(await file.arrayBuffer());
        let pronto: Arquivo;
        if (ehNota) {
          const ext = extensao(file.name);
          const nota = ext === "csv" ? parseCSV(texto, corretora) : ext === "txt" ? parsePDFText(texto, corretora) : parseHTML(texto, corretora);
          pronto = { ...base, status: "pronto", operacoes: nota.operacoes, dataOperacao: nota.data, avisos: nota.erros };
        } else {
          const r = lerExtrato(file.name, texto);
          pronto = { ...base, status: "pronto", lancamentos: r.lancamentos, avisos: r.avisos };
        }
        setArquivos((p) => p.map((a) => (a.id === id ? pronto : a)));
      } catch (e) {
        const erro = e instanceof Error ? e.message : "Não foi possível ler o arquivo.";
        setArquivos((p) => p.map((a) => (a.id === id ? { ...a, status: "erro", erro } : a)));
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  }, [tipo, ehNota, corretora]);

  const remover = (id: string) => setArquivos((p) => p.filter((a) => a.id !== id));

  // Tudo o que foi lido, já no formato de transação, separado do que já existe no Natus.
  const { importar, repetidas } = useMemo(() => {
    const prontos = arquivos.filter((a) => a.status === "pronto");
    const novas = ehNota
      ? prontos.flatMap((a) => operacoesParaTransacoes(a.operacoes ?? [], conta, corretora || "corretora", a.dataOperacao ?? hoje))
      : paraTransacoes(prontos.flatMap((a) => a.lancamentos), { conta, fatura: docType === "fatura", regras });
    return separarDuplicadas(novas, existentes);
  }, [arquivos, ehNota, conta, corretora, hoje, docType, regras, existentes]);

  const totalEntradas = importar.filter((t) => t.tipo === "receita").reduce((s, t) => s + t.valor, 0);
  const totalSaidas = importar.filter((t) => t.tipo === "despesa").reduce((s, t) => s + t.valor, 0);
  const faltaConta = !conta;
  const faltaCorretora = ehNota && !corretora;

  async function confirmar() {
    if (faltaConta) { toast.error("Escolha a conta que recebe os lançamentos."); return; }
    try {
      const gravadas = await criarLote.mutateAsync(importar);
      toast.success(`${gravadas} lançamento(s) importados para ${conta}`);
      setArquivos([]);
    } catch (e) {
      toast.error(mensagemAmigavel(e, "Não foi possível importar."), { id: TOAST_FALHA_GRAVAR });
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Importar Extrato</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Traga os lançamentos do banco, do cartão ou da corretora. O arquivo é lido neste aparelho; só os lançamentos são gravados.
        </p>
      </div>

      {/* 1. O que é e para onde vai */}
      <div className="neon-card rounded-xl p-4 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Tipo de documento</p>
          <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Tipo de documento">
            {TIPOS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={docType === t.id}
                onClick={() => trocarTipo(t.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  docType === t.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                <t.icone className="h-4 w-4" />
                {t.rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="imp-conta">Conta que recebe os lançamentos</Label>
            <Select value={conta} onValueChange={setConta}>
              <SelectTrigger id="imp-conta"><SelectValue placeholder="Escolha a conta" /></SelectTrigger>
              <SelectContent>
                {nomesContas.length === 0 && <SelectItem value="__sem" disabled>Nenhuma conta cadastrada</SelectItem>}
                {nomesContas.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
            {nomesContas.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Cadastre uma conta em <Link to="/contas" className="text-primary underline">Contas Bancárias</Link> antes de importar.
              </p>
            )}
          </div>

          {ehNota && (
            <div className="space-y-1.5">
              <Label htmlFor="imp-corretora">Corretora</Label>
              <Select value={corretora} onValueChange={setCorretora}>
                <SelectTrigger id="imp-corretora"><SelectValue placeholder="Escolha a corretora" /></SelectTrigger>
                <SelectContent>
                  {CORRETORAS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {docType === "fatura" && (
          <p className="text-xs text-muted-foreground">
            Na fatura, as compras vêm como valor positivo no arquivo e entram aqui como despesa; estornos entram como receita.
          </p>
        )}
      </div>

      {/* 2. Arquivo */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Selecionar arquivos ${tipo.formatos.join(" ou ")}`}
        aria-disabled={faltaCorretora}
        onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastando(false); if (!faltaCorretora) void lerArquivos(e.dataTransfer.files); }}
        onClick={() => { if (!faltaCorretora) inputRef.current?.click(); }}
        onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !faltaCorretora) { e.preventDefault(); inputRef.current?.click(); } }}
        className={`drop-zone${arrastando ? " active" : ""} rounded-xl p-10 flex flex-col items-center gap-3 transition-all ${faltaCorretora ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={tipo.aceita}
          className="hidden"
          onChange={(e) => void lerArquivos(e.target.files)}
        />
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${
          arrastando ? "bg-primary text-primary-foreground scale-110" : "bg-primary/10 text-primary"
        }`}>
          <Upload className="h-7 w-7" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-foreground">
            {faltaCorretora ? "Escolha a corretora primeiro" : arrastando ? "Solte os arquivos aqui" : "Arraste arquivos ou clique para selecionar"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Até 20 MB por arquivo</p>
        </div>
        <div className="flex flex-wrap gap-2 mt-1 justify-center">
          {tipo.formatos.map((f) => <Badge key={f} variant="secondary" className="text-xs font-mono">{f}</Badge>)}
        </div>
      </div>

      {/* 3. O que foi lido */}
      {arquivos.length > 0 && (
        <div className="space-y-2">
          {arquivos.map((a) => (
            <div key={a.id} className="space-y-2">
              <div className="neon-card rounded-xl p-4 flex items-start gap-3">
                <div className="shrink-0 mt-0.5 text-muted-foreground">
                  {extensao(a.nome) === "csv" ? <FileSpreadsheet className="h-5 w-5" /> : <FileIcon className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium text-foreground truncate">{a.nome}</p>
                    <span className="text-xs text-muted-foreground shrink-0">{tamanhoLegivel(a.tamanho)}</span>
                  </div>
                  {a.status === "lendo" && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" /> Lendo…
                    </p>
                  )}
                  {a.status === "pronto" && (
                    <p className="text-xs text-success flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {ehNota ? `${a.operacoes?.length ?? 0} operações lidas` : `${a.lancamentos.length} lançamentos lidos`}
                    </p>
                  )}
                  {a.status === "erro" && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> {a.erro}
                    </p>
                  )}
                  {!ehNota && a.avisos.length > 0 && (
                    <details className="mt-1 text-xs text-warning">
                      <summary className="cursor-pointer">{a.avisos.length} linha(s) não lida(s)</summary>
                      <ul className="mt-1 list-disc pl-5 space-y-0.5 text-muted-foreground">
                        {a.avisos.slice(0, 20).map((av, i) => <li key={i}>{av}</li>)}
                        {a.avisos.length > 20 && <li>… e mais {a.avisos.length - 20}</li>}
                      </ul>
                    </details>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => remover(a.id)}
                  aria-label={`Remover ${a.nome}`}
                  className="h-9 w-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted transition-colors shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {ehNota && a.status === "pronto" && a.operacoes && (
                <VisualizadorNotaCorretagem
                  operacoes={a.operacoes}
                  corretora={corretora || "N/A"}
                  data={a.dataOperacao || hoje}
                  erros={a.avisos}
                  onAtualizarOperacoes={(ops) => setArquivos((p) => p.map((x) => (x.id === a.id ? { ...x, operacoes: ops } : x)))}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* 4. Conferir e gravar */}
      {(importar.length > 0 || repetidas.length > 0) && (
        <div className="neon-card rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-foreground">
                {importar.length} lançamento{importar.length === 1 ? "" : "s"} novo{importar.length === 1 ? "" : "s"}
              </p>
              <p className="text-sm text-muted-foreground">
                Entradas <span className="font-mono-numbers text-success">{fmt(totalEntradas)}</span>
                {" · "}Saídas <span className="font-mono-numbers text-destructive">{fmt(totalSaidas)}</span>
                {repetidas.length > 0 && ` · ${repetidas.length} já existia${repetidas.length === 1 ? "" : "m"} e ${repetidas.length === 1 ? "foi ignorado" : "foram ignorados"}`}
              </p>
            </div>
            <Button onClick={confirmar} disabled={importar.length === 0 || faltaConta || criarLote.isPending}>
              {criarLote.isPending ? "Importando…" : faltaConta ? "Escolha a conta" : `Importar ${importar.length} lançamento${importar.length === 1 ? "" : "s"}`}
            </Button>
          </div>

          {importar.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <table className="w-full text-sm">
                <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left">Data</th>
                    <th scope="col" className="px-3 py-2 text-left">Descrição</th>
                    <th scope="col" className="px-3 py-2 text-left">Categoria</th>
                    <th scope="col" className="px-3 py-2 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {importar.slice(0, LINHAS_PREVIA).map((t, i) => (
                    <tr key={i} className="border-t border-border/60">
                      <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{formatDate(t.data)}</td>
                      <td className="px-3 py-2 min-w-[12rem]">{t.descricao}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{t.categoria}</td>
                      <td className={`px-3 py-2 text-right whitespace-nowrap font-mono-numbers ${t.tipo === "receita" ? "text-success" : "text-destructive"}`}>
                        {t.tipo === "receita" ? "+" : "−"}{fmt(t.valor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {importar.length > LINHAS_PREVIA && (
                <p className="px-3 py-2 text-xs text-muted-foreground border-t border-border/60">
                  Mostrando os primeiros {LINHAS_PREVIA}. Todos os {importar.length} serão importados.
                </p>
              )}
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            A categoria vem das suas regras de <Link to="/regras-categoria" className="text-primary underline">auto-categorização</Link>; o que não casar com nenhuma regra entra como “Outros” e pode ser ajustado depois em Movimentações.
          </p>
        </div>
      )}

      {/* Formatos */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="neon-card rounded-xl p-4">
          <p className="text-sm font-semibold text-foreground">OFX</p>
          <p className="text-xs text-muted-foreground mt-1">
            Formato do próprio banco (em geral “Exportar extrato → OFX / Money”). É o mais fiel: use sempre que o banco oferecer.
          </p>
        </div>
        <div className="neon-card rounded-xl p-4">
          <p className="text-sm font-semibold text-foreground">CSV</p>
          <p className="text-xs text-muted-foreground mt-1">
            Precisa ter no cabeçalho data, descrição e valor (ou crédito e débito). PDF e planilha Excel não são lidos: exporte em CSV.
          </p>
        </div>
      </div>
    </div>
  );
}
