import { useEffect, useState, useCallback, useRef } from "react";
import type { Transacao } from "@/stores/transacaoStore";

// ── Tipos ─────────────────────────────────────────────────────────────────────

type OperacaoTipo = "criar" | "atualizar" | "remover";

interface OperacaoPendente {
  id: string;
  timestamp: number;
  tipo: OperacaoTipo;
  entidade: "transacao" | "conta" | "meta";
  dados: unknown;
}

const STORAGE_KEY = "natus_offline_queue";

// ── Fila local (IndexedDB-like via localStorage) ───────────────────────────────

function lerFila(): OperacaoPendente[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function salvarFila(fila: OperacaoPendente[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fila));
  } catch {
    // Storage cheio — silently fail
  }
}

function adicionarNaFila(op: Omit<OperacaoPendente, "id" | "timestamp">) {
  const fila = lerFila();
  const nova: OperacaoPendente = {
    ...op,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  salvarFila([...fila, nova]);
  return nova;
}

function removerDaFila(id: string) {
  const fila = lerFila().filter(op => op.id !== id);
  salvarFila(fila);
}

// ── Cache local de transações ─────────────────────────────────────────────────

const CACHE_TX_KEY = "natus_cache_transacoes";

export function cacheTransacoes(txs: Transacao[]) {
  try {
    localStorage.setItem(CACHE_TX_KEY, JSON.stringify({ data: txs, cachedAt: Date.now() }));
  } catch { /* ignore */ }
}

export function lerCacheTransacoes(): { data: Transacao[]; cachedAt: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_TX_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function limparCacheTransacoes() {
  localStorage.removeItem(CACHE_TX_KEY);
}

// ── Hook principal ────────────────────────────────────────────────────────────

interface UseOfflineSyncOptions {
  /** Função chamada quando volta online para reprocessar a fila. */
  onSync?: (fila: OperacaoPendente[]) => Promise<void>;
  /** Intervalo de tentativa de sync em ms (padrão: 30s). */
  syncInterval?: number;
}

export function useOfflineSync({ onSync, syncInterval = 30_000 }: UseOfflineSyncOptions = {}) {
  const [online, setOnline] = useState(navigator.onLine);
  const [sincronizando, setSincronizando] = useState(false);
  const [ultimaSync, setUltimaSync] = useState<Date | null>(null);
  const [filaPendente, setFilaPendente] = useState<OperacaoPendente[]>(lerFila);
  const syncRef = useRef(onSync);
  syncRef.current = onSync;

  // Monitora conectividade
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Sincroniza quando volta online
  const sincronizar = useCallback(async () => {
    const fila = lerFila();
    if (!fila.length || !syncRef.current) return;

    setSincronizando(true);
    try {
      await syncRef.current(fila);
      salvarFila([]);
      setFilaPendente([]);
      setUltimaSync(new Date());
    } catch {
      // Mantém fila para próxima tentativa
    } finally {
      setSincronizando(false);
    }
  }, []);

  // Auto-sync quando vai online
  useEffect(() => {
    if (online) sincronizar();
  }, [online, sincronizar]);

  // Sync periódico
  useEffect(() => {
    if (!online) return;
    const timer = setInterval(() => {
      if (lerFila().length > 0) sincronizar();
    }, syncInterval);
    return () => clearInterval(timer);
  }, [online, syncInterval, sincronizar]);

  /** Enfileira uma operação para quando voltar online. */
  const enfileirar = useCallback((op: Omit<OperacaoPendente, "id" | "timestamp">) => {
    const nova = adicionarNaFila(op);
    setFilaPendente(lerFila());
    return nova;
  }, []);

  /** Remove uma operação da fila (após sync bem-sucedido). */
  const confirmarSinc = useCallback((id: string) => {
    removerDaFila(id);
    setFilaPendente(lerFila());
  }, []);

  return {
    /** true quando o browser está online. */
    online,
    /** true enquanto está enviando a fila ao servidor. */
    sincronizando,
    /** Data/hora da última sincronização bem-sucedida. */
    ultimaSync,
    /** Operações pendentes aguardando conectividade. */
    filaPendente,
    /** Quantidade de operações pendentes. */
    operacoesPendentes: filaPendente.length,
    /** Adiciona operação à fila offline. */
    enfileirar,
    /** Remove operação da fila após processar manualmente. */
    confirmarSinc,
    /** Força tentativa de sync imediata. */
    sincronizarAgora: sincronizar,
  };
}

// ── Indicador visual (componente utilitário) ──────────────────────────────────

export function statusSincronizacao(online: boolean, sincronizando: boolean, pendentes: number): {
  label: string;
  cor: "success" | "warning" | "error" | "info";
} {
  if (sincronizando) return { label: "Sincronizando...", cor: "info" };
  if (!online && pendentes > 0) return { label: `Offline · ${pendentes} pendente(s)`, cor: "warning" };
  if (!online) return { label: "Offline", cor: "error" };
  if (pendentes > 0) return { label: `${pendentes} item(ns) para sincronizar`, cor: "warning" };
  return { label: "Sincronizado", cor: "success" };
}
