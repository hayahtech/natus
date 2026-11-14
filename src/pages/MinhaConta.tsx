import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, Download, Trash2, Shield, AlertTriangle,
  FileJson, FileSpreadsheet, LogOut, History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useTransacoes, fetchTransacoes } from "@/hooks/useTransacoes";
import { useContas, fetchContas } from "@/hooks/useContas";
import { useMetas, fetchMetas } from "@/hooks/useMetas";
import { fetchTodosRegistros } from "@/hooks/useRegistros";
import { exportarTransacoesCSV, exportarBackupCompleto } from "@/lib/export";
import { supabase } from "@/lib/supabase";
import { secureWipeAll } from "@/lib/secure-storage";
import { toast } from "sonner";
import { useAuditLog } from "@/hooks/useAuditLog";
import { formatarOperacao, formatarTabela } from "@/lib/audit-log";

function mensagem(e: unknown, padrao: string): string {
  return e instanceof Error ? e.message : padrao;
}

export default function MinhaConta() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  // Só para os totais da tela; a exportação busca tudo de novo no banco.
  const { data: transacoes = [] } = useTransacoes();
  const { data: contas = [] } = useContas();
  const { data: metas = [] } = useMetas();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const { entries: auditEntries, loading: auditLoading, error: auditError } = useAuditLog(30);

  // -- Exportar dados (portabilidade LGPD Art. 18, V) --
  // Lê direto do banco no momento do clique: o arquivo nunca sai vazio nem parcial.
  const exportarJSON = useCallback(async () => {
    setExportando(true);
    try {
      const [txs, cts, mts, registros] = await Promise.all([
        fetchTransacoes(), fetchContas(), fetchMetas(), fetchTodosRegistros(),
      ]);
      exportarBackupCompleto({
        titular: { email: user?.email ?? null, criadoEm: user?.created_at ?? null },
        transacoes: txs, contas: cts, metas: mts, registros,
      });
      toast.success("Backup completo exportado");
    } catch (e) {
      toast.error(`Não foi possível exportar: ${mensagem(e, "tente novamente")}`);
    } finally {
      setExportando(false);
    }
  }, [user]);

  const exportarCSV = useCallback(async () => {
    setExportando(true);
    try {
      exportarTransacoesCSV(await fetchTransacoes());
      toast.success("Transações exportadas em CSV");
    } catch (e) {
      toast.error(`Não foi possível exportar: ${mensagem(e, "tente novamente")}`);
    } finally {
      setExportando(false);
    }
  }, []);

  // -- Excluir dados (LGPD Art. 18, VI) --
  const excluirConta = useCallback(async () => {
    if (deleteInput !== "EXCLUIR") return;
    setDeleting(true);

    try {
      // 1. Apaga tudo no banco numa transação só (ou apaga tudo, ou não apaga nada).
      // O client tipado ainda não conhece a função; isola o cast aqui.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any).rpc("natus_excluir_conta");
      if (error) throw new Error(error.message);

      // 2. Limpa o que ficou no aparelho (itens cifrados + chave mestra).
      await secureWipeAll();

      // 3. Encerra a sessão.
      await signOut();

      toast.success("Seus dados do Natus foram excluídos");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(`Erro ao excluir os dados: ${mensagem(err, "tente novamente")}`);
    } finally {
      setDeleting(false);
    }
  }, [deleteInput, signOut, navigate]);

  return (
    <div className="space-y-8 animate-fade-in max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
          <User className="h-6 w-6 text-primary" /> Minha Conta
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Gerencie seus dados pessoais, exporte informações e exerça seus direitos previstos na LGPD.
        </p>
      </div>

      {/* Informações da conta */}
      <section className="neon-card rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <Shield className="h-4 w-4" /> Informações da conta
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
              {transacoes.length} transações, {contas.length} contas, {metas.length} metas
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Guarda dos dados</span>
            <p className="font-medium text-foreground">Enquanto a conta existir</p>
          </div>
        </div>
      </section>

      {/* Exportar dados (portabilidade) */}
      <section className="neon-card rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <Download className="h-4 w-4" /> Exportar seus dados (Art. 18, V LGPD)
        </h2>
        <p className="text-sm text-muted-foreground">
          Exporte todos os seus dados em formato aberto: transações, contas, metas, investimentos, dívidas, família, documentos e regras.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" onClick={exportarJSON} disabled={exportando}>
            <FileJson className="h-4 w-4 mr-1.5" />
            Backup completo (JSON)
          </Button>
          <Button variant="outline" size="sm" onClick={exportarCSV} disabled={exportando}>
            <FileSpreadsheet className="h-4 w-4 mr-1.5" />
            Transações (CSV)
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
                      entry.operacao === "INSERT" && "bg-success/10 text-success",
                      entry.operacao === "UPDATE" && "bg-info/10 text-info",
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
          <LogOut className="h-4 w-4" /> Sessão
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
          <Trash2 className="h-4 w-4" /> Excluir meus dados (Art. 18, VI LGPD)
        </h2>
        <div className="flex items-start gap-3 bg-destructive/5 rounded-lg p-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div className="text-sm text-muted-foreground space-y-1">
            <p>
              <strong className="text-destructive">Ação irreversível.</strong> Todos os seus dados
              do Natus serão excluídos para sempre:
            </p>
            <ul className="list-disc pl-5 space-y-0.5 text-xs">
              <li>Transações, contas bancárias, metas e aportes</li>
              <li>Investimentos, consórcios, dívidas, compras planejadas, família, seguros e documentos</li>
              <li>Regras de categorização e de recorrência, e o histórico de atividade</li>
              <li>Dados guardados neste aparelho</li>
            </ul>
            <p className="text-xs">
              O seu acesso (e-mail e senha) é o mesmo de outros aplicativos HayaH e continua existindo.
              Para removê-lo também, peça pelo contato da Política de Privacidade.
            </p>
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
            Quero excluir meus dados
          </Button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Digite <strong className="text-destructive">EXCLUIR</strong> para confirmar:
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Digite EXCLUIR para confirmar" value={deleteInput}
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
                {deleting ? "Excluindo..." : "Confirmar exclusão"}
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
