# Natus — Gestão Financeira Pessoal

Aplicativo de finanças pessoais (pessoa física): contas, lançamentos, orçamento, metas, dívidas, investimentos, família e relatórios para o imposto de renda.

Produção: https://natus-lime.vercel.app (deploy manual, `vercel deploy --prod`).

## Stack

| Camada | Tecnologia |
|---|---|
| Interface | React 18 + TypeScript + Vite 6 |
| Dados | Supabase (Postgres + Auth + RLS), tabelas `natus_*` |
| Estado de servidor | TanStack Query v5 — única fonte de verdade dos dados |
| UI | shadcn/ui + Radix + Tailwind |
| Formulários | React Hook Form + Zod 4 |
| Gráficos | Recharts |
| Testes | Vitest 5 (unitários) + Playwright (e2e) |

## Rodar

```bash
npm install
cp .env.example .env   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev            # http://localhost:8080
```

| Comando | O que faz |
|---|---|
| `npm run typecheck` | `tsc -b --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest |
| `npm run test:e2e` | Playwright (sobe o dev server sozinho) |
| `npm run build` | typecheck + build de produção |

Nunca rode `npm run build` com o `npm run dev` ativo na mesma pasta.

## Regras que não se quebram

1. **Dinheiro é inteiro em centavos.** Na memória, nos cálculos e no JSON de `natus_registros`. O banco guarda reais em `numeric(14,2)`; a conversão acontece só em `src/api/mappers.ts`. Entrada do usuário passa por `lerCentavos`, exibição por `fmt` — ver `src/lib/dinheiro.ts`.
2. **Os dados vêm do banco.** Não há cópia em store nem dado de usuário em `localStorage`. Telas leem com `useTransacoes`, `useContas`, `useMetas`, `useRegistros` e gravam com as mutations dos mesmos arquivos.
3. **Nada é apagado sozinho.** Não existe purga automática. Exclusão só por ação do usuário (`natus_excluir_conta`).
4. **Banco compartilhado.** O Supabase "rad" serve ~30 apps. Só se mexe em `natus_*`. Leia `supabase/README.md` antes de qualquer DDL.
5. **Fontes self-hosted, sem modo escuro, sem cor crua do Tailwind** — ver `CLAUDE.md`.

## Estrutura

```
src/
├── api/mappers.ts        # banco (reais, snake_case) ↔ app (centavos, camelCase)
├── types/financeiro.ts   # Transacao, Conta, MetaFinanceira…
├── hooks/                # useTransacoes, useContas, useMetas, useRegistros, useRecorrentes,
│                         # useRegrasCategoria, useAuth, useAuditLog, usePessoas
├── lib/
│   ├── dinheiro.ts       # centavos: ler, arredondar, dividir
│   ├── extrato.ts        # leitura de OFX e CSV (extrato e fatura)
│   ├── recorrentes.ts    # ocorrências de lançamentos recorrentes
│   ├── auto-categorizacao.ts
│   ├── irpf.ts · saude.ts · painel.ts   # cálculos puros, com teste
│   ├── export.ts         # CSV e backup completo em JSON
│   ├── secure-storage.ts # AES-GCM para o pouco que fica no aparelho
│   └── rate-limiter.ts
├── components/           # AppLayout, AppSidebar, HeroCard, StatCard, charts/, ui/ (shadcn)
├── contexts/             # Theme (Linho/Grafite), Profile, Notification
├── pages/                # Dashboard, Login, MinhaConta, Privacidade, financeiro/*, relatorios/*
└── test/                 # espelha lib/, hooks/ e components/
supabase/migrations/      # schema versionado
e2e/                      # Playwright
```

## Onde cada dado mora

| Dado | Tabela |
|---|---|
| Lançamentos, contas, metas e aportes | `natus_transacoes`, `natus_contas`, `natus_metas_financeiras`, `natus_aportes_meta` |
| Investimentos, consórcios, dívidas, compras planejadas, família, seguros, garantias, documentos, regras de recorrência e de categoria, cenários de aposentadoria, orçamento | `natus_registros` (um item por linha, `dados jsonb`, separado por `tipo`) |
| Histórico de atividade | `natus_audit_log` (preenchido por trigger) |
| No aparelho | só preferências (tema, filtro de pessoa, checklist dispensado, notificações) |

## Importar extrato

`/importar-extrato` lê **OFX** e **CSV** no próprio navegador (`src/lib/extrato.ts`), aplica as regras de auto-categorização, ignora o que já existe na conta e grava em lote. PDF e Excel não são lidos. Nota de corretagem aceita CSV, TXT e HTML.

## Segurança

- RLS em todas as tabelas, por `auth.uid() = user_id`.
- CSP, HSTS e demais cabeçalhos em `vercel.json` (`font-src 'self'`: fonte por CDN não carrega).
- Rate limit de login no banco (`natus_check_auth_rate_limit`) e de escrita por trigger.
- Exportação e exclusão de dados em Minha Conta (LGPD art. 18).

Avaliação e fila de pendências: `SCORECARD.md`.
