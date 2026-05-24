import { useEffect, useState, useCallback, useRef } from "react";
import type { Transacao } from "@/stores/transacaoStore";
import { secureSetItem, secureGetItem, secureRemoveItem } from "@/lib/secure-storage";

// -- Tipos --

type OperacaoTipo = "criar" | "atualizar" | "remover";

interface OperacaoPendente {
  id: string;
  timestamp: number;
  tipo: OperacaoTipo;
  entidade: "transacao" | "conta" | "meta";
  dados: unknown;
}

const STORAGE_KEY = "natus_offline_queue";
const CACHE_TX_KEY = "natus_cache_transacoes";

// -- Fila local (criptografada via secure-storage) --

async function lerFila(): Promise<OperacaoPendente[]> {
  try {
    const raw = await secureGetItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function salvarFila(fila: OperacaoPendente[]) {
  try {
    await secureSetItem(STORAGE_KEY, JSON.stringify(fila));
  } catch {
    // Storage cheio — silently fail
  }
}

async function adicionarNaFila(op: Omit<OperacaoPendente, "id" | "timestamp">) {
  const fila = await lerFila();
  const nova: OperacaoPendente = {
    ...op,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  await salvarFila([...fila, nova]);
  return nova;
}

async function removerDaFila(id: string) {
  const fila = (await lerFila()).filter(op => op.id !== id);
  await salvarFila(fila);
}

// -- Cache local de transacoes (criptografado) --

export async function cacheTransacoes(txs: Transacao[]) {
  try {
    await secureSetItem(CACHE_TX_KEY, JSON.stringify({ data: txs, cachedAt: Date.now() }));
  } catch { /* ignore */ }
}

export async function lerCacheTransacoes(): Promise<{ data: Transacao[]; cachedAt: number } | null> {
  try {
    const raw = await secureGetItem(CACHE_TX_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function limparCacheTransacoes() {
  secureRemoveItem(CACHE_TX_KEY);
}

// -- Hook principal --

interface UseOfflineSyncOptions {
  /** Funcao chamada quando volta online para reprocessar a fila. */
  onSync?: (fila: OperacaoPendente[]) => Promise<void>;
  /** Intervalo de tentativa de sync em ms (padrao: 30s). */
  syncInterval?: number;
}

export function useOfflineSync({ onSync, syncInterval = 30_000 }: UseOfflineSyncOptions = {}) {
  const [online, setOnline] = useState(navigator.onLine);
  const [sincronizando, setSincronizando] = useState(false);
  const [ultimaSync, setUltimaSync] = useState<Date | null>(null);
  const [filaPendente, setFilaPendente] = useState<OperacaoPendente[]>([]);
  const syncRef = useRef(onSync);
  syncRef.current = onSync;

  // Carrega fila inicial
  useEffect(() => {
    lerFila().then(setFilaPendente);
  }, []);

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
    const fila = await lerFila();
    if (!fila.length || !syncRef.current) return;

    setSincronizando(true);
    try {
      await syncRef.current(fila);
      await salvarFila([]);
      setFilaPendente([]);
      setUltimaSync(new Date());
    } catch {
      // Mantem fila para proxima tentativa
    } finally {
      setSincronizando(false);
    }
  }, []);

  // Auto-sync quando vai online
  useEffect(() => {
    if (online) sincronizar();
  }, [online, sincronizar]);

  // Sync periodico
  useEffect(() => {
    if (!online) return;
    const timer = setInterval(() => {
      lerFila().then((fila) => {
        if (fila.length > 0) sincronizar();
      });
    }, syncInterval);
    return () => clearInterval(timer);
  }, [online, syncInterval, sincronizar]);

  /** Enfileira uma operacao para quando voltar online. */
  const enfileirar = useCallback(async (op: Omit<OperacaoPendente, "id" | "timestamp">) => {
    const nova = await adicionarNaFila(op);
    const fila = await lerFila();
    setFilaPendente(fila);
    return nova;
  }, []);

  /** Remove uma operacao da fila (apos sync bem-sucedido). */
  const confirmarSinc = useCallback(async (id: string) => {
    await removerDaFila(id);
    const fila = await lerFila();
    setFilaPendente(fila);
  }, []);

  return {
    /** true quando o browser esta online. */
    online,
    /** true enquanto esta enviando a fila ao servidor. */
    sincronizando,
    /** Data/hora da ultima sincronizacao bem-sucedida. */
    ultimaSync,
    /** Operacoes pendentes aguardando conectividade. */
    filaPendente,
    /** Quantidade de operacoes pendentes. */
    operacoesPendentes: filaPendente.length,
    /** Adiciona operacao a fila offline. */
    enfileirar,
    /** Remove operacao da fila apos processar manualmente. */
    confirmarSinc,
    /** Forca tentativa de sync imediata. */
    sincronizarAgora: sincronizar,
  };
}

// -- Indicador visual (componente utilitario) --

export function statusSincronizacao(online: boolean, sincronizando: boolean, pendentes: number): {
  label: string;
  cor: "success" | "warning" | "error" | "info";
} {
  if (sincronizando) return { label: "Sincronizando...", cor: "info" };
  if (!online && pendentes > 0) return { label: `Offline - ${pendentes} pendente(s)`, cor: "warning" };
  if (!online) return { label: "Offline", cor: "error" };
  if (pendentes > 0) return { label: `${pendentes} item(ns) para sincronizar`, cor: "warning" };
  return { label: "Sincronizado", cor: "success" };
}
