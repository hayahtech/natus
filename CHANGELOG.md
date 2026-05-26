# Changelog

Todas as mudancas notaveis do projeto Natus.

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [0.1.0] — 2026-05-24

### Adicionado

- **Dashboard** com graficos de tendencia, categoria, previsao e saude financeira
- **CRUD completo** de transacoes, contas, metas financeiras e aportes
- **18 paginas** financeiras (movimentacoes, orcamento, investimentos, dividas, etc.)
- **3 relatorios** (IRPF, doacoes do exercicio, gastos por pessoa)
- **Autenticacao** via email/senha e magic link (Supabase Auth)
- **Rate limiting** duplo: client-side (localStorage) + server-side (RPC Postgres)
- **Audit log** com triggers automaticos e visualizacao em MinhaConta (LGPD Art. 18, I)
- **RLS** em todas as tabelas com `FORCE ROW LEVEL SECURITY`
- **TypeScript strict mode** completo (zero erros)
- **PWA** com service worker, offline-first, cache de fontes
- **Dark mode** via ThemeContext
- **Code-splitting** por rota (lazy loading) + chunks manuais (vendor, router, charts, ui)
- **Testes unitarios** (Vitest): rate-limiter, audit-log, validators, stores, hooks
- **Testes E2E** (Playwright): auth, LGPD, offline, transacoes
- **Validacao** CPF/CNPJ com suporte ao novo formato alfanumerico (IN RFB 2.119/2022)
- **Schemas Zod** centralizados para todos os formularios
- **Regras de categorizacao** automatica de transacoes
- **Perfil** pessoal vs. empresarial (ProfileContext)
- **Conformidade LGPD**: privacidade, consentimento, audit trail, retencao 5 anos

### Stack

- React 18 + TypeScript 5.8 + Vite 6
- Supabase (PostgreSQL + Auth + RLS + Edge Functions)
- Zustand 5 + TanStack React Query 5
- Shadcn UI + Radix UI + Tailwind CSS
- React Hook Form + Zod
- Recharts
- Vitest + Playwright
