import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, Download, Trash2, Shield, AlertTriangle,
  FileJson, FileSpreadsheet, Clock, Database, LogOut, History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useTransacaoStore } from "@/stores/transacaoStore";
import { useContaStore } from "@/stores/contaStore";
import { useMetaStore } from "@/stores/metaStore";
import { exportarTransacoesCSV, exportarTransacoesJSON, exportarBackupCompleto } from "@/lib/export";
import { supabase } from "@/lib/supabase";
import { secureRemoveItem, secureWipeAll } from "@/lib/secure-storage";
import { toast } from "sonner";
import { useAuditLog } from "@/hooks/useAuditLog";
import { formatarOperacao, formatarTabela } from "@/lib/audit-log";

const RETENTION_YEARS = 5;

export default function MinhaConta() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { transacoes } = useTransacaoStore();
  const { contas } = useContaStore();
  const { metas } = useMetaStore();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const { entries: auditEntries, loading: auditLoading, error: auditError } = useAuditLog(30);

  // -- Exportar dados (portabilidade LGPD Art. 18, V) --
  const exportarJSON = useCallback(() => {
    exportarBackupCompleto({ transacoes, contas, metas });
    toast.success("Backup exportado em JSON");
  }, [transacoes, contas, metas]);

  const exportarCSV = useCallback(() => {
    exportarTransacoesCSV(transacoes);
    toast.success("Transacoes exportadas em CSV");
  }, [transacoes]);

  const exportarPortabilidade = useCallback(() => {
    const dados = {
      versao: "1.0",
      formato: "portabilidade-lgpd",
      exportadoEm: new Date().toISOString(),
      titular: {
        email: user?.email ?? "desconhecido",
        criadoEm: user?.created_at ?? null,
      },
      dados: {
        transacoes,
        contas,
        metas,
      },
      metadados: {
        totalTransacoes: transacoes.length,
        totalContas: contas.length,
        totalMetas: metas.length,
        retencaoAnos: RETENTION_YEARS,
      },
    };
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `natus_portabilidade_${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Dados de portabilidade exportados");
  }, [transacoes, contas, metas, user]);

  // -- Excluir conta (LGPD Art. 18, VI) --
  const excluirConta = useCallback(async () => {
    if (deleteInput !== "EXCLUIR") return;
    setDeleting(true);

    try {
      // 1. Apagar dados das tabelas Supabase (order matters for FK)
      const userId = user?.id;
      if (userId) {
        // Aportes de meta primeiro (FK para metas)
        await supabase.from("natus_aportes_meta").delete().eq("user_id", userId);
        // Depois as entidades principais
        await Promise.all([
          supabase.from("natus_transacoes").delete().eq("user_id", userId),
          supabase.from("natus_contas").delete().eq("user_id", userId),
          supabase.from("natus_metas_financeiras").delete().eq("user_id", userId),
        ]);
      }

      // 2. Limpar dados locais (criptografados e plain)
      const localKeys = [
        "natus:recorrentes:v1",
        "natus:regras-categoria:v1",
        "natus_offline_queue",
        "natus_cache_transacoes",
      ];
      for (const key of localKeys) {
        secureRemoveItem(key);
        localStorage.removeItem(key); // plain fallback
      }
      // Limpa todos os sec_* + master key no IndexedDB
      await secureWipeAll();

      // 3. Deslogar
      await signOut();

      toast.success("Conta e dados excluidos com sucesso");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(
        `Erro ao excluir conta: ${err instanceof Error ? err.message : "tente novamente"}`
      );
    } finally {
      setDeleting(false);
    }
  }, [deleteInput, user, signOut, navigate]);

  const dataRetencao = new Date();
  dataRetencao.setFullYear(dataRetencao.getFullYear() - RETENTION_YEARS);

  return (
    <div className="space-y-8 animate-fade-in max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
          <User className="h-6 w-6 text-primary" /> Minha Conta
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Gerencie seus dados pessoais, exporte informacoes e exerca seus direitos previstos na LGPD.
        </p>
      </div>

      {/* Informacoes da conta */}
      <section className="neon-card rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <Shield className="h-4 w-4" /> Informacoes da conta
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">E-mail</span>
            <p className="font-medium text-foreground">{user?.email ?? "Modo desenvolvimento"}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Conta criada em</span>
            <p className="font-medium text-foreground">
              {user?.created_at
                ? new Date(user.created_at).toLocaleDateString("pt-BR")
                : "N/A"}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Total de dados</span>
            <p className="font-medium text-foreground">
              {transacoes.length} transacoes, {contas.length} contas, {metas.length} metas
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Retencao de dados</span>
            <p className="font-medium text-foreground flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {RETENTION_YEARS} anos
            </p>
          </div>
        </div>
      </section>

      {/* Exportar dados (portabilidade) */}
      <section className="neon-card rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <Download className="h-4 w-4" /> Exportar seus dados (Art. 18, V LGPD)
        </h2>
        <p className="text-sm text-muted-foreground">
          Exporte todos os seus dados em formato aberto para portabilidade ou backup pessoal.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" onClick={exportarPortabilidade}>
            <Database className="h-4 w-4 mr-1.5" />
            Portabilidade completa (JSON)
          </Button>
          <Button variant="outline" size="sm" onClick={exportarJSON}>
            <FileJson className="h-4 w-4 mr-1.5" />
            Backup JSON
          </Button>
          <Button variant="outline" size="sm" onClick={exportarCSV}>
            <FileSpreadsheet className="h-4 w-4 mr-1.5" />
            Transacoes CSV
          </Button>
        </div>
      </section>

      {/* Histórico de atividade (Art. 18, I LGPD — direito de acesso) */}
      <section className="neon-card rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <History className="h-4 w-4" /> Histórico de atividade (últimas 30 ações)
        </h2>
        <p className="text-xs text-muted-foreground">
          Registro de todas as criações, edições e exclusões nos seus dados (LGPD Art. 18, I).
        </p>

        {auditLoading && (
          <p className="text-sm text-muted-foreground animate-pulse">Carregando histórico...</p>
        )}

        {auditError && (
          <p className="text-sm text-destructive">Erro ao carregar histórico: {auditError}</p>
        )}

        {!auditLoading && !auditError && auditEntries.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma atividade registrada ainda.</p>
        )}

        {!auditLoading && auditEntries.length > 0 && (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {auditEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start justify-between gap-3 py-2 border-b border-border/50 last:border-0 text-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={[
                      "shrink-0 rounded px-1.5 py-0.5 text-xs font-medium",
                      entry.operacao === "INSERT" && "bg-green-500/10 text-green-600 dark:text-green-400",
                      entry.operacao === "UPDATE" && "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                      entry.operacao === "DELETE" && "bg-destructive/10 text-destructive",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {formatarOperacao(entry.operacao)}
                  </span>
                  <span className="truncate text-foreground">{formatarTabela(entry.tabela)}</span>
                </div>
                <time
                  className="shrink-0 text-xs text-muted-foreground"
                  dateTime={entry.criado_em}
                  title={new Date(entry.criado_em).toLocaleString("pt-BR")}
                >
                  {new Date(entry.criado_em).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sair */}
      <section className="neon-card rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <LogOut className="h-4 w-4" /> Sessao
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await signOut();
            navigate("/login", { replace: true });
          }}
        >
          <LogOut className="h-4 w-4 mr-1.5" />
          Sair da conta
        </Button>
      </section>

      {/* Zona de perigo — excluir conta */}
      <section className="rounded-xl border-2 border-destructive/30 p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-destructive flex items-center gap-2">
          <Trash2 className="h-4 w-4" /> Excluir conta e dados (Art. 18, VI LGPD)
        </h2>
        <div className="flex items-start gap-3 bg-destructive/5 rounded-lg p-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div className="text-sm text-muted-foreground space-y-1">
            <p>
              <strong className="text-destructive">Acao irreversivel.</strong> Todos os seus dados
              serao permanentemente excluidos:
            </p>
            <ul className="list-disc pl-5 space-y-0.5 text-xs">
              <li>Transacoes, contas bancarias e metas financeiras</li>
              <li>Regras de categorizacao e recorrencia</li>
              <li>Cache offline e dados locais criptografados</li>
              <li>Conta de autenticacao e sessoes ativas</li>
            </ul>
          </div>
        </div>

        {!confirmDelete ? (
          <Button
            variant="outline"
            size="sm"
            className="border-destructive/50 text-destructive hover:bg-destructive/10"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-4 w-4 mr-1.5" />
            Quero excluir minha conta
          </Button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Digite <strong className="text-destructive">EXCLUIR</strong> para confirmar:
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={deleteInput}
                onChange={(e) => setDeleteInput(e.target.value)}
                placeholder="EXCLUIR"
                disabled={deleting}
                className="flex-1 px-3 py-2 rounded-lg text-sm border border-destructive/30 bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-destructive"
              />
              <Button
                variant="destructive"
                size="sm"
                disabled={deleteInput !== "EXCLUIR" || deleting}
                onClick={excluirConta}
              >
                {deleting ? "Excluindo..." : "Confirmar exclusao"}
              </Button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setConfirmDelete(false); setDeleteInput(""); }}
              disabled={deleting}
            >
              Cancelar
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
