# Changelog

Todas as mudancas notaveis do projeto Natus.

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado] — 2026-12-12

Lote 2 do scorecard (fila de 12/12/2026). Detalhe em `SCORECARD.md`.

### Corrigido

- Família › Divisão: "Registrar acerto" dizia "Transferência criada" sem criar nada. Agora pede a conta e grava a transferência em Movimentações; o botão some quando o mês já foi acertado.
- Família › Mesada: "Configurar mesada" não fazia nada. Agora abre o diálogo (valor, dia, parte guardada, conta).
- Orçamento Familiar: o cartão "±8% do orçado" era número fixo; agora mostra o quanto do orçado foi gasto no mês. O cartão de poupança só diz "Meta atingida" quando atingiu.
- Dependências: `npm audit fix` levou as vulnerabilidades de 15 para 7 (a crítica `cross-spawn` saiu; resta `react-router` 6, que só resolve na v7).
- Dependências: `react-router-dom` 6.30 → 7.18.7. As falhas de redirecionamento aberto e ReDoS do `react-router` só tinham correção na v7. O app só usa a API de biblioteca (`BrowserRouter`, `Routes`, `Link`, `useNavigate`…), então nenhum arquivo de código mudou. `npm audit`: 7 → 5, zero alta.

### Qualidade

- Lint zerado: 41 avisos → 0 (imports e variáveis sem uso, `any` tipado, escapes inúteis em regex, dependência de `useMemo` em Aposentadoria). Removidos `generateId` (sem uso) e o código morto de edição em `VisualizadorNotaCorretagem`. Testes 367 → 365 (saíram os 2 de `generateId`).

### Segurança (auditoria de 12/12/2026)

- Planilha exportada: o Excel em português separa por ";", então uma descrição como `loja;=HIPERLINK(...)` (nome de quem mandou o PIX, vindo do extrato) virava fórmula na segunda célula. Agora todo campo com separador vai entre aspas; número negativo puro deixa de ganhar apóstrofo.
- Banco (migration `20261212160000`): usuário logado perdeu TRUNCATE (que ignora RLS), TRIGGER e REFERENCES nas tabelas `natus_*`; histórico de alterações passou a ser só leitura; aporte só entra em meta própria (a regra estava na migration 002 e nunca chegou ao banco); o limite de login é fixado no servidor (5 por minuto, só a chave `auth:login:<e-mail>`) e não deixa mais encher o banco com chaves inventadas; `natus_registros` e `natus_aportes_meta` ganharam limite de inserção, e cada registro passa a ter no máximo 16 KB (5 mil por usuário); aporte de valor zero ou negativo é recusado; funções de gatilho sem EXECUTE para anon/authenticated.
- Banco (migration `20261212180000`): teto TOTAL por usuário — 200 contas, 500 metas, 5 mil aportes e 30 mil lançamentos —, porque o limite por minuto sozinho deixava encher o banco compartilhado (1000 lançamentos por minuto são ~1,4 milhão por dia, e cada UPDATE/DELETE grava uma cópia no histórico, sem limite). Passou do teto, o comando inteiro volta com mensagem em português. O histórico de alterações para de gravar quando o usuário tem 30 mil linhas ou a tabela passa de 64 MiB (sem derrubar a operação). Custo medido: 1000 lançamentos de uma vez, 350 ms contra 275 ms antes.
- Login: saíram cadastro e link mágico, que não tinham tela e ficavam expostos no código. O link mágico criaria conta no login compartilhado e mandaria o link para a URL padrão do banco, que não é a do Natus.
- Cabeçalhos: `connect-src` só aceita o Supabase do Natus (antes, qualquer `*.supabase.co`, por onde um script injetado mandaria dados para um projeto do atacante); `object-src 'none'`; `X-Frame-Options: DENY`, igual ao `frame-ancestors 'none'`; `Cross-Origin-Opener-Policy: same-origin`; `X-XSS-Protection: 0` (o filtro antigo dos navegadores abria vazamento).
- `/.well-known/security.txt` com o contato para relato de falha; o service worker deixa de trocar esse arquivo e o `robots.txt` pelo `index.html`.

## [0.2.0] — 2026-11-14

Lote do primeiro scorecard (nota 6,0). Detalhe em `SCORECARD.md`.

### Corrigido

- **Purga automática removida**: transações com mais de 5 anos eram apagadas a cada login, sem perguntar.
- **Recorrentes** e **auto-categorização** gravavam só na memória; agora gravam no banco.
- **IRPF**, **backup** e **exclusão de dados** liam cópia em memória (vazia em acesso direto); agora leem o banco.
- **Exclusão de dados** apaga tudo do Natus numa transação (`natus_excluir_conta`), não só três tabelas.
- **Importar Extrato** era simulação; agora lê OFX e CSV de verdade, sem duplicar o que já existe.
- Contraste de `primary`, `destructive` e `muted-foreground` nos dois modos; página 404 em português;
  breadcrumb, título da aba, manifesto PWA e caminhos de artefato do CI.

### Mudado

- **Dinheiro em centavos inteiros** em todo o app (`src/lib/dinheiro.ts`); o banco segue em `numeric(14,2)`.
- **Zustand removido**: TanStack Query é a única fonte de verdade.
- Regras de recorrência, regras de categoria, cenários de aposentadoria e orçamento saem do aparelho
  e vão para `natus_registros`.
- Zod 4, Vitest 5; vulnerabilidades de dependência de 37 para 15, nenhuma alta ou crítica.
- Cores cruas do Tailwind trocadas por tokens; token `success`, `warning` e `info` criados.

### Banco

- Baseline dos triggers de rate limit que só existiam em produção.
- `natus_transacoes_rate_limit`: 30 → 1000 inserções por minuto (importação em lote).
- `natus_rate_limits`: privilégios de `anon` e `authenticated` revogados.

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
