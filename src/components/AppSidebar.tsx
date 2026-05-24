import { useLocation } from "react-router-dom";
import {
  LayoutDashboard, Wallet, Target, ShoppingCart, TrendingUp,
  PiggyBank, HeartPulse, BarChart3, ShieldCheck,
  Sun, Moon, Settings, Gift, User, Users,
  FileUp, CreditCard, Receipt, Building2, ArrowLeftRight,
  Repeat, Tag, FileText,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useTheme } from "@/contexts/ThemeContext";
import { useProfile } from "@/contexts/ProfileContext";
import {
  Sidebar, SidebarContent, SidebarHeader, SidebarFooter, SidebarGroup,
  SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem,
  SidebarMenuButton, useSidebar,
} from "@/components/ui/sidebar";

/* ─── Tipos ──────────────────────────────────────────────────────────────── */
interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  highlight?: "primary" | "lime";  // estilo especial
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

/* ─── Estrutura de navegação ─────────────────────────────────────────────── */
const NAV: NavGroup[] = [
  {
    label: "Financeiro",
    items: [
      { to: "/movimentacoes",     label: "Movimentações",     icon: ArrowLeftRight },
      { to: "/contas",            label: "Contas Bancárias",  icon: Building2      },
      { to: "/recorrentes",       label: "Recorrentes",       icon: Repeat         },
      { to: "/regras-categoria",  label: "Auto-categorização",icon: Tag            },
      { to: "/importar-extrato",  label: "Importar Extrato",  icon: FileUp, highlight: "lime" },
    ],
  },
  {
    label: "Planejamento",
    items: [
      { to: "/orcamento-familiar",  label: "Orçamento Familiar",  icon: Wallet       },
      { to: "/metas",               label: "Metas Financeiras",   icon: Target       },
      { to: "/compras-planejadas",  label: "Compras Planejadas",  icon: ShoppingCart },
      { to: "/dividas",             label: "Dívidas",             icon: CreditCard   },
    ],
  },
  {
    label: "Análise",
    items: [
      { to: "/analise-gastos",   label: "Análise de Gastos", icon: BarChart3  },
      { to: "/saude-financeira", label: "Saúde Financeira",  icon: HeartPulse },
    ],
  },
  {
    label: "Patrimônio & Futuro",
    items: [
      { to: "/investimentos",     label: "Investimentos",      icon: TrendingUp  },
      { to: "/aposentadoria",     label: "Aposentadoria",      icon: PiggyBank   },
      { to: "/consorcios",        label: "Consórcios",         icon: Receipt     },
      { to: "/protecao-garantias",label: "Proteção & Garantias",icon: ShieldCheck },
    ],
  },
  {
    label: "Família",
    items: [
      { to: "/familia", label: "Família", icon: Users },
    ],
  },
  {
    label: "Relatórios",
    items: [
      { to: "/relatorios/doacoes",       label: "Doações do Exercício", icon: Gift },
      { to: "/relatorios/gastos-por-pessoa", label: "Gastos por Pessoa",icon: User },
      { to: "/relatorios/irpf",          label: "IRPF",                 icon: FileText },
    ],
  },
];

/* ─── Componente ─────────────────────────────────────────────────────────── */
export function AppSidebar() {
  const { state, toggleSidebar } = useSidebar();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { profile } = useProfile();
  const collapsed = state === "collapsed";

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <Sidebar collapsible="icon">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <SidebarHeader className="p-0">
        <div className="flex items-center gap-3 px-3 py-3 border-b border-sidebar-border">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-sm">
            <span className="text-white font-black text-xs">N</span>
          </div>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="font-display font-bold text-sidebar-foreground text-sm leading-none">Natus</p>
                <p className="text-[10px] text-sidebar-foreground/45 mt-0.5">Gestão Pessoal</p>
              </div>
              {/* Toggle de tema compacto no header */}
              <button
                onClick={toggleTheme}
                title={theme === "dark" ? "Mudar para modo claro" : "Mudar para modo escuro"}
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                  theme === "dark"
                    ? "bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300"
                    : "bg-primary/10 hover:bg-primary/18 text-primary"
                }`}
              >
                {theme === "dark"
                  ? <Moon className="h-3.5 w-3.5" />
                  : <Sun  className="h-3.5 w-3.5" />
                }
              </button>
            </>
          )}
          {collapsed && (
            <button
              onClick={toggleTheme}
              className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${
                theme === "dark"
                  ? "bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300"
                  : "bg-primary/10 hover:bg-primary/18 text-primary"
              }`}
            >
              {theme === "dark" ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
            </button>
          )}
        </div>
      </SidebarHeader>

      {/* ── Content ────────────────────────────────────────────────────── */}
      <SidebarContent className="py-1">

        {/* Dashboard — sempre visível no topo */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location.pathname === "/"}>
                  <NavLink to="/">
                    <LayoutDashboard className="h-4 w-4" />
                    {!collapsed && <span>Dashboard</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Grupos dinâmicos — sem separators entre eles */}
        {NAV.map((group) => (
          <SidebarGroup key={group.label}>
            {!collapsed && (
              <SidebarGroupLabel>
                {group.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map(item => {
                  const active = isActive(item.to);
                  const isLime = item.highlight === "lime";

                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={active}>
                        <NavLink
                          to={item.to}
                          className={
                            isLime && !active
                              ? "text-lime-600 dark:text-lime-400 hover:text-lime-700 dark:hover:text-lime-300 hover:bg-lime-500/10 transition-colors"
                              : "hover:text-sidebar-primary hover:bg-sidebar-primary/10 transition-colors"
                          }
                        >
                          <item.icon
                            className={`h-4 w-4 ${isLime && !active ? "text-lime-600 dark:text-lime-400" : ""}`}
                          />
                          {!collapsed && (
                            <span className={isLime && !active ? "font-bold tracking-wide" : ""}>
                              {item.label}
                            </span>
                          )}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <SidebarFooter className="border-t border-sidebar-border p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={isActive("/minha-conta")}>
              <NavLink to="/minha-conta">
                <User className="h-4 w-4" />
                {!collapsed && <span>Minha Conta</span>}
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={isActive("/configuracoes")}>
              <NavLink to="/configuracoes">
                <Settings className="h-4 w-4" />
                {!collapsed && <span>Configuracoes</span>}
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
