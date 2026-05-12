import { useState, useCallback, useRef, useEffect } from "react";
import { Upload, FileText, FileSpreadsheet, File, X, CheckCircle2, AlertCircle, CreditCard, Building2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import VisualizadorNotaCorretagem from "@/components/VisualizadorNotaCorretagem";
import { parseCSV, parseHTML, parsePDFText, ehNotaCorretagem } from "@/lib/parseNotaCorretagem";
import type { OperacaoBolsaForm } from "@/lib/schemas";

type FileStatus = "idle" | "parsing" | "done" | "error";
type DocType = "extrato" | "fatura" | "nota_corretagem";

interface ImportFile {
  id: string;
  file: File;
  status: FileStatus;
  progress: number;
  rows?: number;
  error?: string;
  operacoes?: OperacaoBolsaForm[];
  dataOperacao?: string;
  errosParser?: string[];
}

const ACCEPTED = ".pdf,.csv,.xlsx,.xls,.ofx,.qif,.txt";
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

function fileIcon(name: string) {
  if (name.endsWith(".pdf")) return <FileText className="h-5 w-5 text-red-400" />;
  if (name.match(/\.(xlsx|xls)$/)) return <FileSpreadsheet className="h-5 w-5 text-emerald-400" />;
  if (name.endsWith(".csv")) return <FileSpreadsheet className="h-5 w-5 text-green-400" />;
  return <File className="h-5 w-5 text-blue-400" />;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function lerArquivo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error("Erro ao ler arquivo"));
    reader.readAsText(file);
  });
}

function simulateParse(id: string, file: File, docType: DocType, corretora: string | null, setFiles: React.Dispatch<React.SetStateAction<ImportFile[]>>) {
  let progress = 0;

  if (docType === "nota_corretagem" && corretora) {
    // Parser de nota de corretagem
    lerArquivo(file).then(conteudo => {
      let resultado;
      const ext = file.name.split(".").pop()?.toLowerCase();

      if (ext === "pdf" || ext === "txt") {
        resultado = parsePDFText(conteudo, corretora);
      } else if (ext === "csv") {
        resultado = parseCSV(conteudo, corretora);
      } else {
        resultado = parseHTML(conteudo, corretora);
      }

      setFiles(prev => prev.map(f =>
        f.id === id
          ? {
              ...f,
              status: "done",
              progress: 100,
              rows: resultado.operacoes.length,
              operacoes: resultado.operacoes,
              dataOperacao: resultado.data,
              errosParser: resultado.erros,
            }
          : f
      ));
    }).catch(err => {
      setFiles(prev => prev.map(f =>
        f.id === id
          ? { ...f, status: "error", error: err.message }
          : f
      ));
    });
  } else {
    // Parser genérico de extrato/fatura
    const interval = setInterval(() => {
      progress += Math.random() * 25 + 5;
      if (progress >= 100) {
        clearInterval(interval);
        setFiles(prev => prev.map(f =>
          f.id === id
            ? { ...f, status: "done", progress: 100, rows: Math.floor(Math.random() * 80) + 20 }
            : f
        ));
      } else {
        setFiles(prev => prev.map(f =>
          f.id === id ? { ...f, progress: Math.min(progress, 95) } : f
        ));
      }
    }, 150);
  }
}

const banks = [
  { name: "Nubank", color: "bg-purple-500", letter: "N" },
  { name: "Itaú", color: "bg-orange-500", letter: "I" },
  { name: "Bradesco", color: "bg-red-500", letter: "B" },
  { name: "Santander", color: "bg-red-700", letter: "S" },
  { name: "Caixa", color: "bg-blue-700", letter: "C" },
  { name: "BB", color: "bg-yellow-500", letter: "B" },
  { name: "Inter", color: "bg-orange-400", letter: "I" },
  { name: "C6", color: "bg-zinc-800", letter: "C" },
];

const brokers = [
  { name: "BTG Pactual", color: "bg-blue-600", letter: "B" },
  { name: "XP Investimentos", color: "bg-orange-600", letter: "X" },
  { name: "Itaú Corretora", color: "bg-orange-500", letter: "I" },
  { name: "Bradesco Corretora", color: "bg-red-500", letter: "B" },
  { name: "Clear", color: "bg-cyan-500", letter: "C" },
  { name: "Avenue", color: "bg-indigo-600", letter: "A" },
  { name: "InterInvest", color: "bg-orange-400", letter: "I" },
  { name: "Easynvest", color: "bg-green-500", letter: "E" },
];

export default function ImportarExtrato() {
  const [files, setFiles] = useState<ImportFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [selectedBroker, setSelectedBroker] = useState<string | null>(null);
  const [docType, setDocType] = useState<DocType>("extrato");
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((incoming: FileList | null) => {
    if (!incoming) return;
    const newFiles: ImportFile[] = Array.from(incoming)
      .filter(f => {
        const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
        if (!["pdf", "csv", "xlsx", "xls", "ofx", "qif", "txt"].includes(ext)) return false;
        if (f.size > MAX_FILE_SIZE) return false;
        return true;
      })
      .map(f => ({
        id: `${f.name}-${Date.now()}-${Math.random()}`,
        file: f,
        status: "parsing" as FileStatus,
        progress: 0,
      }));

    if (!newFiles.length) return;
    setFiles(prev => [...prev, ...newFiles]);
    newFiles.forEach(f => {
      const corretora = docType === "nota_corretagem" ? selectedBroker : selectedBank;
      simulateParse(f.id, f.file, docType, corretora, setFiles);
    });
  }, [docType, selectedBank, selectedBroker]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const remove = (id: string) => setFiles(prev => prev.filter(f => f.id !== id));

  const doneCount = files.filter(f => f.status === "done").length;
  const totalRows = files.filter(f => f.status === "done").reduce((s, f) => s + (f.rows ?? 0), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">Importar Extrato</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Importe extratos bancários e faturas de cartão para análise automática de gastos.
        </p>
      </div>

      {/* Tipo do documento */}
      <div className="neon-card rounded-xl p-4 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tipo de documento</p>
        <div className="flex gap-3">
          {(["extrato", "fatura", "nota_corretagem"] as const).map(t => (
            <button
              key={t}
              onClick={() => {
                setDocType(t);
                if (t === "nota_corretagem") setSelectedBank(null);
                else setSelectedBroker(null);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${
                docType === t
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/40"
              }`}
            >
              {t === "extrato" && <Building2 className="h-4 w-4" />}
              {t === "fatura" && <CreditCard className="h-4 w-4" />}
              {t === "nota_corretagem" && <TrendingUp className="h-4 w-4" />}
              {t === "extrato" ? "Extrato Bancário" : t === "fatura" ? "Fatura Cartão" : "Nota de Corretagem"}
            </button>
          ))}
        </div>

        {/* Banco ou Corretora */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            {docType === "nota_corretagem" ? "Corretora" : "Banco / Instituição"}
          </p>
          <div className="flex flex-wrap gap-2">
            {docType === "nota_corretagem" ? (
              <>
                {brokers.map(b => (
                  <button
                    key={b.name}
                    onClick={() => setSelectedBroker(prev => prev === b.name ? null : b.name)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      selectedBroker === b.name
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full ${b.color} text-white text-[8px] flex items-center justify-center font-bold`}>
                      {b.letter}
                    </span>
                    {b.name}
                  </button>
                ))}
                <button
                  onClick={() => setSelectedBroker("outra")}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    selectedBroker === "outra"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  Outra
                </button>
              </>
            ) : (
              <>
                {banks.map(b => (
                  <button
                    key={b.name}
                    onClick={() => setSelectedBank(prev => prev === b.name ? null : b.name)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      selectedBank === b.name
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full ${b.color} text-white text-[8px] flex items-center justify-center font-bold`}>
                      {b.letter}
                    </span>
                    {b.name}
                  </button>
                ))}
                <button
                  onClick={() => setSelectedBank("outro")}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    selectedBank === "outro"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  Outro
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`drop-zone${dragging ? " active" : ""} rounded-xl p-10 flex flex-col items-center gap-3 cursor-pointer transition-all`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED}
          className="hidden"
          onChange={e => addFiles(e.target.files)}
        />
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${
          dragging ? "bg-primary text-white scale-110" : "bg-primary/10 text-primary"
        }`}>
          <Upload className="h-7 w-7" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-foreground">
            {dragging ? "Solte os arquivos aqui" : "Arraste arquivos ou clique para selecionar"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">PDF, CSV, XLSX, OFX, QIF, TXT • Máx. 20 MB por arquivo</p>
        </div>
        <div className="flex flex-wrap gap-2 mt-1 justify-center">
          {["PDF", "CSV", "XLSX", "OFX", "TXT"].map(ext => (
            <Badge key={ext} variant="secondary" className="text-[10px] font-mono">{ext}</Badge>
          ))}
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map(f => (
            <div key={f.id} className="space-y-2">
              <div className="neon-card rounded-xl p-4 flex items-center gap-3">
                <div className="shrink-0">{fileIcon(f.file.name)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium text-foreground truncate">{f.file.name}</p>
                    <span className="text-xs text-muted-foreground shrink-0">{formatSize(f.file.size)}</span>
                  </div>
                  {f.status === "parsing" && (
                    <Progress value={f.progress} className="h-1.5" />
                  )}
                  {f.status === "done" && (
                    <p className="text-xs text-emerald-500 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> {f.rows} {docType === "nota_corretagem" ? "operações" : "transações"} identificadas
                    </p>
                  )}
                  {f.status === "error" && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> {f.error ?? "Erro ao processar"}
                    </p>
                  )}
                </div>
                <button onClick={() => remove(f.id)} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Visualizador de Nota de Corretagem */}
              {docType === "nota_corretagem" && f.status === "done" && f.operacoes && (
                <VisualizadorNotaCorretagem
                  operacoes={f.operacoes}
                  corretora={selectedBroker || "N/A"}
                  data={f.dataOperacao || new Date().toISOString().split("T")[0]}
                  erros={f.errosParser}
                  onAtualizarOperacoes={ops => {
                    setFiles(prev => prev.map(file =>
                      file.id === f.id ? { ...file, operacoes: ops, rows: ops.length } : file
                    ));
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Summary + CTA */}
      {doneCount > 0 && (
        <div className="neon-card-emerald rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-foreground">
              {doneCount} arquivo{doneCount > 1 ? "s" : ""} processado{doneCount > 1 ? "s" : ""}
            </p>
            <p className="text-sm text-muted-foreground">
              {totalRows} {docType === "nota_corretagem" ? "operações" : "transações"} pronta{totalRows !== 1 ? "s" : ""} para importação
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">Revisar</Button>
            <Button size="sm" className="bg-primary text-white hover:bg-primary/90">
              {docType === "nota_corretagem" ? "Importar Operações" : "Importar e Categorizar"}
            </Button>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { title: "PDF", desc: "Extratos, faturas e notas em PDF — OCR automático.", icon: FileText, color: "text-red-400" },
          { title: "CSV / Excel", desc: "Formatos tabulares — selecione colunas de valor e data.", icon: FileSpreadsheet, color: "text-emerald-400" },
          { title: "OFX / QIF", desc: "Formato nativo dos bancos — importação 100% fiel.", icon: File, color: "text-blue-400" },
          { title: "Notas de Corretagem", desc: "Automaticamente detecta ativos, quantidade e preço.", icon: TrendingUp, color: "text-amber-400" },
        ].map(item => (
          <div key={item.title} className="neon-card rounded-xl p-4 space-y-1.5">
            <item.icon className={`h-5 w-5 ${item.color}`} />
            <p className="text-sm font-semibold text-foreground">{item.title}</p>
            <p className="text-xs text-muted-foreground">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
