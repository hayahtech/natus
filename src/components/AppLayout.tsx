import { Outlet, useLocation, Navigate, Link } from "react-router-dom";
import { SeletorPessoa } from "@/components/Pessoa";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useState, useCallback, useEffect } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import {
  Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbSeparator, BreadcrumbPage,
} from "@/components/ui/breadcrumb";

const breadcrumbMap: Record<string, { parent?: { label: string; href?: string }; label: string }> = {
  "/": { label: "Dashboard" },
  "/orcamento-familiar": { label: "Orçamento Familiar" },
  "/metas": { label: "Metas Financeiras" },
  "/compras-planejadas": { label: "Compras Planejadas" },
  "/analise-gastos": { label: "Análise de Gastos" },
  "/investimentos": { label: "Investimentos" },
  "/aposentadoria": { label: "Aposentadoria" },
  "/consorcios": { label: "Consórcios" },
  "/protecao-garantias": { label: "Proteção & Garantias" },
  "/saude-financeira": { label: "Saúde Financeira" },
  "/familia": { label: "Família" },
  "/recorrentes": { label: "Recorrentes" },
  "/regras-categoria": { label: "Auto-categorização" },
  "/relatorios/irpf": { parent: { label: "Relatórios" }, label: "IRPF" },
  "/relatorios/doacoes": { parent: { label: "Relatórios" }, label: "Doações do Exercício" },
  "/relatorios/gastos-por-pessoa": { parent: { label: "Relatórios" }, label: "Gastos por Pessoa" },
  "/movimentacoes": { label: "Movimentações" },
  "/contas": { label: "Contas Bancárias" },
  "/importar-extrato": { parent: { label: "Financeiro" }, label: "Importar Extrato" },
  "/dividas": { parent: { label: "Financeiro" }, label: "Dívidas" },
  "/minha-conta": { label: "Minha Conta" },
};

export function AppLayout() {
  const location = useLocation();
  const crumb = breadcrumbMap[location.pathname];
  const { user, loading } = useAuth();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    onChange();
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    document.title = crumb ? `${crumb.label} · Natus` : "Natus";
  }, [crumb]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background natus-gradient">
        <div className="flex flex-col items-center gap-3">
          <img src="/natus-mark.png" alt="Natus" width={40} height={40} className="w-10 h-10 rounded-xl shadow-lg" />
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Carregando Natus...</p>
        </div>
      </div>
    );
  }

  if (!user && !import.meta.env.DEV) {
    return <Navigate to="/login" replace />;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full natus-gradient">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center border-b border-border/70 px-4 bg-background/55 backdrop-blur-xl backdrop-saturate-150 shrink-0 sticky top-0 z-30">
            <SidebarTrigger className="mr-3" aria-label="Alternar sidebar" />
            <div className="flex-1 min-w-0">
              {crumb ? (
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <Link to="/">Início</Link>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    {crumb.parent && (
                      <>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                          {crumb.parent.href ? (
                            <BreadcrumbLink asChild>
                              <Link to={crumb.parent.href}>{crumb.parent.label}</Link>
                            </BreadcrumbLink>
                          ) : (
                            <span className="text-muted-foreground">{crumb.parent.label}</span>
                          )}
                        </BreadcrumbItem>
                      </>
                    )}
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
              ) : (
                <h2 className="font-display text-sm font-semibold text-foreground">Natus</h2>
              )}
            </div>
            <SeletorPessoa />
            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? "Sair da tela cheia" : "Tela cheia"}
              aria-label={isFullscreen ? "Sair da tela cheia" : "Entrar em tela cheia"}
              className="ml-2 w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
            >
              {isFullscreen
                ? <Minimize2 className="h-4 w-4" />
                : <Maximize2 className="h-4 w-4" />
              }
            </button>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-x-hidden animate-fade-in">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
