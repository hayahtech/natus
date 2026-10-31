import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "@/lib/query-client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ProfileProvider } from "@/contexts/ProfileContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { AuthProvider } from "@/hooks/useAuth";
import { AppLayout } from "@/components/AppLayout";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SkeletonStatGrid } from "@/components/ui/skeletons";

// Páginas eager (entry points)
import Dashboard from "@/pages/Dashboard";
import NotFound from "@/pages/NotFound";
import Login from "@/pages/Login";

// Financeiro pessoal — lazy
const OrcamentoFamiliar = lazy(() => import("@/pages/financeiro/OrcamentoFamiliar"));
const ComprasPlanejadas = lazy(() => import("@/pages/financeiro/ComprasPlanejadas"));
const Investimentos = lazy(() => import("@/pages/financeiro/Investimentos"));
const Aposentadoria = lazy(() => import("@/pages/financeiro/Aposentadoria"));
const SaudeFinanceira = lazy(() => import("@/pages/financeiro/SaudeFinanceira"));
const AnaliseGastos = lazy(() => import("@/pages/financeiro/AnaliseGastos"));
const Familia = lazy(() => import("@/pages/financeiro/Familia"));
const ProtecaoGarantias = lazy(() => import("@/pages/financeiro/ProtecaoGarantias"));
const MetasFinanceiras = lazy(() => import("@/pages/financeiro/MetasFinanceiras"));
const Consorcios = lazy(() => import("@/pages/financeiro/Consorcios"));
const ImportarExtrato = lazy(() => import("@/pages/financeiro/ImportarExtrato"));
const Dividas = lazy(() => import("@/pages/financeiro/Dividas"));
const Movimentacoes = lazy(() => import("@/pages/financeiro/Movimentacoes"));
const Contas = lazy(() => import("@/pages/financeiro/Contas"));
const Recorrentes = lazy(() => import("@/pages/financeiro/Recorrentes"));
const RegrasCategoria = lazy(() => import("@/pages/financeiro/RegrasCategoria"));

// Relatórios — lazy
const DoacoesExercicio = lazy(() => import("@/pages/relatorios/DoacoesExercicio"));
const GastosPorPessoa = lazy(() => import("@/pages/relatorios/GastosPorPessoa"));
const IRPF = lazy(() => import("@/pages/relatorios/IRPF"));

// LGPD & Conta — lazy
const Privacidade = lazy(() => import("@/pages/Privacidade"));
const MinhaConta = lazy(() => import("@/pages/MinhaConta"));

const queryClient = createQueryClient();

function PageFallback() {
  return (
    <div className="space-y-6">
      <div className="h-32 rounded-2xl bg-muted/40 animate-pulse" />
      <SkeletonStatGrid />
    </div>
  );
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ProfileProvider>
            <NotificationProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <Suspense fallback={<PageFallback />}>
                    <Routes>
                      <Route element={<AppLayout />}>
                        <Route path="/" element={<Dashboard />} />

                        {/* Financeiro Pessoal */}
                        <Route path="/orcamento-familiar" element={<OrcamentoFamiliar />} />
                        <Route path="/compras-planejadas" element={<ComprasPlanejadas />} />
                        <Route path="/investimentos" element={<Investimentos />} />
                        <Route path="/aposentadoria" element={<Aposentadoria />} />
                        <Route path="/saude-financeira" element={<SaudeFinanceira />} />
                        <Route path="/analise-gastos" element={<AnaliseGastos />} />
                        <Route path="/familia" element={<Familia />} />
                        <Route path="/protecao-garantias" element={<ProtecaoGarantias />} />
                        <Route path="/metas" element={<MetasFinanceiras />} />
                        <Route path="/consorcios" element={<Consorcios />} />
                        <Route path="/importar-extrato" element={<ImportarExtrato />} />
                        <Route path="/dividas" element={<Dividas />} />
                        <Route path="/movimentacoes" element={<Movimentacoes />} />
                        <Route path="/contas" element={<Contas />} />
                        <Route path="/recorrentes" element={<Recorrentes />} />
                        <Route path="/regras-categoria" element={<RegrasCategoria />} />

                        {/* Relatórios */}
                        <Route path="/relatorios/doacoes" element={<DoacoesExercicio />} />
                        <Route path="/relatorios/gastos-por-pessoa" element={<GastosPorPessoa />} />
                        <Route path="/relatorios/irpf" element={<IRPF />} />

                        {/* Conta & LGPD */}
                        <Route path="/minha-conta" element={<MinhaConta />} />
                        {/* Link antigo do menu: nunca houve página de configurações */}
                        <Route path="/configuracoes" element={<Navigate to="/minha-conta" replace />} />
                      </Route>

                      <Route path="/login" element={<Login />} />
                      <Route path="/privacidade" element={<Privacidade />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </BrowserRouter>
              </TooltipProvider>
            </NotificationProvider>
          </ProfileProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
