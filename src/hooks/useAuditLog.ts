import { useState, useEffect } from "react";
import { buscarAuditLog, type AuditLogEntry } from "@/lib/audit-log";

interface UseAuditLogResult {
  entries: AuditLogEntry[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAuditLog(limite: number = 50): UseAuditLogResult {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    buscarAuditLog(limite).then(({ data, error: err }) => {
      if (cancelled) return;
      setEntries(data);
      setError(err);
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [limite, tick]);

  return {
    entries,
    loading,
    error,
    refetch: () => setTick((t) => t + 1),
  };
}
