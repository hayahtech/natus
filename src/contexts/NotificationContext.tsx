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

// ── Mock notifications ─────────────────────────────────────
const now = new Date();
function hoursAgo(h: number) { return new Date(now.getTime() - h * 3600000).toISOString(); }
function daysAgo(d: number) { return new Date(now.getTime() - d * 86400000).toISOString(); }

const mockNotifications: AppNotification[] = [
  // Urgente
  { id: "n1", severity: "urgente", title: "Cartão de crédito vence amanhã", description: "Nubank — fatura R$ 3.240,00", icon: "credit-card", timestamp: hoursAgo(1), read: false, link: "/financeiro/contas", category: "financeiro" },
  { id: "n2", severity: "urgente", title: "Categoria Restaurantes acima do orçamento", description: "+R$ 150 acima do limite de março", icon: "trending-up", timestamp: hoursAgo(4), read: false, link: "/financeiro/orcamento", category: "orcamento" },

  // Atenção
  { id: "n3", severity: "atencao", title: "Meta 'Reserva de Emergência' atrasada", description: "Progresso: 62% — prazo em 45 dias", icon: "target", timestamp: hoursAgo(2), read: false, link: "/financeiro/metas", category: "metas" },
  { id: "n4", severity: "atencao", title: "Investimento com vencimento em 7 dias", description: "CDB Itaú — R$ 8.500,00", icon: "trending-up", timestamp: hoursAgo(6), read: false, link: "/financeiro/investimentos", category: "investimentos" },
  { id: "n5", severity: "atencao", title: "Dívida: parcela vence em 3 dias", description: "Financiamento veículo — R$ 980,00", icon: "wallet", timestamp: hoursAgo(10), read: true, link: "/financeiro/dividas", category: "financeiro" },

  // Informativo
  { id: "n6", severity: "informativo", title: "Novo extrato disponível para importar", description: "Banco Itaú — período 01 a 15/04", icon: "file-down", timestamp: hoursAgo(3), read: false, link: "/financeiro/importar-extrato", category: "financeiro" },
  { id: "n7", severity: "informativo", title: "Relatório mensal de gastos disponível", description: "Março 2026 — 47 transações registradas", icon: "bar-chart-2", timestamp: daysAgo(1), read: true, link: "/financeiro/analise-gastos", category: "relatorios" },
  { id: "n8", severity: "informativo", title: "Score de saúde financeira atualizado", description: "Seu score subiu 4 pontos este mês", icon: "activity", timestamp: daysAgo(1), read: true, link: "/financeiro/saude-financeira", category: "saude" },

  // Sucesso
  { id: "n9", severity: "sucesso", title: "Aporte mensal registrado", description: "Meta 'Aposentadoria' — R$ 500,00 adicionados", icon: "check-circle", timestamp: hoursAgo(2), read: false, link: "/financeiro/metas", category: "metas" },
  { id: "n10", severity: "sucesso", title: "Orçamento do mês dentro do limite", description: "Você usou 87% do orçado em março", icon: "check-circle", timestamp: daysAgo(2), read: true, link: "/financeiro/orcamento", category: "orcamento" },
  { id: "n11", severity: "sucesso", title: "Compra planejada quitada", description: "MacBook Pro — pagamento confirmado", icon: "shopping-bag", timestamp: daysAgo(3), read: true, link: "/financeiro/compras-planejadas", category: "compras" },
];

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
  const [notifications, setNotifications] = useState<AppNotification[]>(mockNotifications);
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
