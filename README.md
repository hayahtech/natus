# Natus — Gestão Financeira Pessoal

Aplicativo de gestão financeira pessoal construído com React, TypeScript, Supabase e Shadcn UI.

## Stack

| Camada        | Tecnologia                          |
|---------------|-------------------------------------|
| Framework     | React 18 + TypeScript               |
| Build         | Vite 6                              |
| Backend       | Supabase (Postgres + Auth + RLS)    |
| Estado        | Zustand + React Query (TanStack v5) |
| UI            | Shadcn UI + Radix UI + Tailwind CSS |
| Formulários   | React Hook Form + Zod               |
| Gráficos      | Recharts                            |
| Roteamento    | React Router v6                     |

## Setup local

```bash
# 1. Clone e instale
npm install

# 2. Configure variáveis de ambiente
cp .env.example .env
# Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY

# 3. Inicie o servidor de desenvolvimento
npm run dev
```

## Estrutura de pastas

```
src/
├── api/              # SDK type-safe sobre Supabase
│   ├── transacoes.ts # CRUD + queries de transações
│   └── contas.ts     # CRUD + saldo de contas
│
├── components/
│   ├── charts/       # Gráficos reutilizáveis (Recharts)
│   ├── ui/           # Componentes Shadcn UI
│   ├── DataTable.tsx          # Tabela genérica parametrizada
│   ├── FiltroTransacoes.tsx   # Painel de filtros avançados
│   ├── AppLayout.tsx          # Layout principal com sidebar
│   └── HeroCard.tsx           # Card de destaque com KPIs
│
├── contexts/
│   ├── ThemeContext.tsx        # Dark/light mode
│   ├── ProfileContext.tsx      # Perfil pessoal vs empresarial
│   └── NotificationContext.tsx # Sistema de notificações
│
├── hooks/
│   ├── useAuth.tsx             # Autenticação Supabase
│   ├── useTransacoes.ts        # React Query + store sync
│   ├── useContas.ts            # React Query + store sync
│   ├── useMetas.ts             # React Query + store sync
│   ├── useAlertasOrcamento.ts  # Alertas inteligentes de orçamento
│   └── useOfflineSync.ts       # Fila offline + sync automático
│
├── lib/
│   ├── format.ts       # Formatação de moeda, data, etc.
│   ├── schemas.ts      # Schemas Zod centralizados
│   ├── validators.ts   # Validação CPF/CNPJ
│   ├── export.ts       # Exportação CSV/JSON/backup
│   ├── supabase.ts     # Cliente Supabase configurado
│   └── utils.ts        # Utilitários gerais (cn, etc.)
│
├── pages/
│   ├── Dashboard.tsx
│   └── financeiro/
│       ├── Movimentacoes.tsx
│       ├── Contas.tsx
│       ├── MetasFinanceiras.tsx
│       ├── Investimentos.tsx
│       ├── Dividas.tsx
│       ├── AnaliseGastos.tsx
│       └── ...
│
└── stores/
    ├── transacaoStore.ts  # Estado global de transações
    ├── contaStore.ts      # Estado global de contas
    └── metaStore.ts       # Estado global de metas
```

## Como adicionar uma nova página financeira

1. Crie `src/pages/financeiro/NovaPagina.tsx`
2. Adicione a rota em `src/App.tsx`:
   ```tsx
   <Route path="/nova-pagina" element={<NovaPagina />} />
   ```
3. Adicione o link no sidebar em `src/components/AppSidebar.tsx`
4. Use `HeroCard` para o banner principal e `DataTable` para listas

## Como adicionar um novo gráfico

1. Crie `src/components/charts/GraficoNovo.tsx`
2. Exporte no barrel `src/components/charts/index.ts`
3. Use Recharts com os gradientes e tooltips definidos nos outros gráficos como referência

## Schemas e validação

Todos os schemas Zod estão centralizados em `src/lib/schemas.ts`.
Use-os diretamente com React Hook Form:

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { transacaoSchema, type TransacaoForm } from "@/lib/schemas";

const form = useForm<TransacaoForm>({
  resolver: zodResolver(transacaoSchema),
  defaultValues: { tipo: "despesa", status: "confirmada" },
});
```

## Exportação de dados

```ts
import { exportarTransacoesCSV, exportarBackupCompleto } from "@/lib/export";

// Exportar transações do mês
exportarTransacoesCSV(transacoes, "abril_2026.csv");

// Backup completo
exportarBackupCompleto({ transacoes, contas, metas });
```

## Alertas inteligentes

```tsx
import { useAlertasOrcamento } from "@/hooks/useAlertasOrcamento";

const { alertasCategoria, alertaMensal, transacoesPendentes } = useAlertasOrcamento({
  limitesCategoria: [
    { categoria: "Alimentação", limite: 1500 },
    { categoria: "Lazer", limite: 600 },
  ],
  limiteGastoMensal: 8000,
});
```

## Modo offline

```tsx
import { useOfflineSync } from "@/hooks/useOfflineSync";

const { online, operacoesPendentes, enfileirar } = useOfflineSync({
  onSync: async (fila) => {
    for (const op of fila) await processarOperacao(op);
  },
});
```

## Scripts

```bash
# Desenvolvimento
npm run dev            # Servidor em http://localhost:8080
npm run preview        # Preview do build de producao

# Qualidade
npm run build          # TypeScript check + Vite build
npm run typecheck      # Apenas verificacao de tipos (tsc --noEmit)
npm run lint           # ESLint
npm run format         # Prettier (formatar)
npm run format:check   # Prettier (verificar sem alterar)

# Testes
npm test               # Vitest (unitarios, run once)
npm run test:watch     # Vitest (watch mode)
npm run test:coverage  # Vitest + coverage report
npm run test:e2e       # Playwright (E2E headless)
npm run test:e2e:ui    # Playwright (E2E com UI interativa)
```

## Documentacao

| Arquivo | Conteudo |
|---------|----------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Diagrama de fluxo, camadas, decisoes arquiteturais |
| [TYPESCRIPT_STRICT.md](./TYPESCRIPT_STRICT.md) | Status do strict mode e proximas flags |
| [CHANGELOG.md](./CHANGELOG.md) | Historico de mudancas por versao |
| [supabase/README.md](./supabase/README.md) | Migrations, RLS audit, RPCs, verificacao pos-deploy |
