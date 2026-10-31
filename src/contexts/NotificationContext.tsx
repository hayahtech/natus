import React, { createContext, useContext, useState, useCallback } from "react";

// ── Types ──────────────────────────────────────────────────
export type NotificationSeverity = "urgente" | "atencao" | "informativo" | "sucesso";

export interface AppNotification {
  id: string;
  severity: NotificationSeverity;
  title: string;
  description?: string;
  icon: string; // lucide icon name key
  timestamp: string; // ISO
  read: boolean;
  link?: string; // route to navigate
  category: string;
}

export interface NotificationSettings {
  urgente: boolean;
  atencao: boolean;
  informativo: boolean;
  sucesso: boolean;
  antecedenciaVencimento: number; // days
  emailFrequency: "imediata" | "diario" | "semanal" | "desativado";
}

const defaultSettings: NotificationSettings = {
  urgente: true, atencao: true, informativo: true, sucesso: true,
  antecedenciaVencimento: 3,
  emailFrequency: "diario",
};

// ── Context ────────────────────────────────────────────────
interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  settings: NotificationSettings;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  updateSettings: (s: Partial<NotificationSettings>) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [settings, setSettings] = useState<NotificationSettings>(() => {
    try {
      const saved = localStorage.getItem("notification_settings");
      return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
    } catch { return defaultSettings; }
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const updateSettings = useCallback((partial: Partial<NotificationSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      localStorage.setItem("notification_settings", JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, settings, markAsRead, markAllAsRead, updateSettings }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationProvider");
  return ctx;
}

// ── Helpers ────────────────────────────────────────────────
export function timeAgo(iso: string): string {
  const diff = new Date().getTime() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}min atrás`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h atrás`;
  const days = Math.floor(hours / 24);
  return `${days}d atrás`;
}

export const severityConfig: Record<NotificationSeverity, { label: string; color: string; bg: string; dot: string }> = {
  urgente: { label: "Urgente", color: "text-destructive", bg: "bg-destructive/10", dot: "bg-destructive" },
  atencao: { label: "Atenção", color: "text-yellow-600 dark:text-yellow-400", bg: "bg-yellow-500/10", dot: "bg-yellow-500" },
  informativo: { label: "Informativo", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-500/10", dot: "bg-blue-500" },
  sucesso: { label: "Sucesso", color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10", dot: "bg-emerald-500" },
};
