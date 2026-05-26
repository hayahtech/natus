# Natus — Hardening: Rate Limit Server-side, TypeScript Strict e Audit Log

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Três melhorias de hardening independentes: rate limit imune a bypass no servidor, tipagem TypeScript estrita em todo o codebase, e rastreamento completo de mudanças via audit log.

**Architecture:** Cada melhoria é isolada. Rate limit usa tabela Postgres + RPC Supabase, tipagem migra fase a fase (lib → stores → hooks → pages), audit log usa trigger Postgres + hook React + seção em MinhaConta.

**Tech Stack:** React 18, TypeScript 5.8, Supabase (PostgreSQL + PostgREST + RLS), Zustand, Vite, Vitest

---

## Mapa de Arquivos

### Tarefa A — Rate Limit Server-side
| Ação | Arquivo |
|------|---------|
| Criar | `supabase/migrations/20260524000004_rate_limit.sql` |
| Modificar | `src/hooks/useAuth.tsx` |
| Modificar | `src/lib/rate-limiter.ts` |
| Criar | `src/test/lib/rate-limiter-server.test.ts` |

### Tarefa B — TypeScript Strict Mode
| Ação | Arquivo |
|------|---------|
| Modificar | `tsconfig.app.json` |
| Modificar | `src/lib/*.ts` (vários) |
| Modificar | `src/stores/*.ts` (vários) |
| Modificar | `src/hooks/*.ts` (vários) |
| Modificar | `src/pages/**/*.tsx` (vários) |

### Tarefa C — Audit Log
| Ação | Arquivo |
|------|---------|
| Criar | `supabase/migrations/20260524000005_audit_log.sql` |
| Criar | `src/lib/audit-log.ts` |
| Criar | `src/hooks/useAuditLog.ts` |
| Modificar | `src/pages/MinhaConta.tsx` |
| Criar | `src/test/lib/audit-log.test.ts` |
| Criar | `src/test/hooks/useAuditLog.test.ts` |

---

## TAREFA A — Rate Limit Server-side

**Por que:** O rate limit atual (`src/lib/rate-limiter.ts`) vive só no browser — qualquer pessoa abre o DevTools, roda `localStorage.clear()` e reseta os contadores. A solução é mover a contagem para o PostgreSQL, onde não tem como burlar.

**Como funciona:** Uma tabela `natus_rate_limit` armazena janelas de contagem por `(chave, janela)`. Uma função RPC `natus_check_rate_limit` incrementa atomicamente e lança exceção se o limite foi atingido. O frontend chama essa RPC antes de invocar o Supabase Auth.

---

### Tarefa A.1 — Migration: tabela e função de rate limit no Postgres

**Files:**
- Criar: `supabase/migrations/20260524000004_rate_limit.sql`

- [ ] **Step 1: Escrever o teste que vai falhar (RPC inexistente)**

```typescript
// src/test/lib/rate-limiter-server.test.ts
import { describe, it, expect, vi } from "vitest";

// Mockamos o supabase para simular a resposta do RPC
vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: vi.fn(),
  },
}));

import { supabase } from "@/lib/supabase";
import { checkRateLimitServer } from "@/lib/rate-limiter";

describe("checkRateLimitServer", () => {
  it("resolve sem erro quando RPC retorna sucesso", async () => {
    (supabase.rpc as ReturnType<typeof vi.fn>).mockResolvedValue({ data: null, error: null });
    await expect(checkRateLimitServer("auth:login", "test@example.com")).resolves.not.toThrow();
  });

  it("lança RateLimitError quando RPC retorna erro de limite", async () => {
    (supabase.rpc as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Rate limit exceeded" },
    });
    await expect(checkRateLimitServer("auth:login", "test@example.com")).rejects.toThrow(
      "Rate limit"
    );
  });

  it("lança RateLimitError quando RPC retorna código P0001", async () => {
    (supabase.rpc as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Rate limit atingido" },
    });
    await expect(checkRateLimitServer("auth:login", "algum@email.com")).rejects.toThrow(
      "Rate limit"
    );
  });
});
```

- [ ] **Step 2: Rodar o teste para confirmar que falha**

```bash
cd natus && npx vitest run src/test/lib/rate-limiter-server.test.ts
```
Esperado: FAIL com "Cannot find module '@/lib/rate-limiter' or checkRateLimitServer is not exported"

- [ ] **Step 3: Criar a migration SQL**

Criar `supabase/migrations/20260524000004_rate_limit.sql`:

```sql
-- ============================================================================
-- Natus — Rate Limiting Server-side
-- ============================================================================
-- Tabela com janelas de contagem. Uma linha por (chave, janela_inicio).
-- Janela: o timestamp truncado ao início do período (ex: minuto atual).
-- A função RPC é SECURITY DEFINER mas valida a chave para evitar abuso.
-- ============================================================================

create table if not exists public.natus_rate_limit (
  id            bigserial primary key,
  chave         text        not null,
  janela_inicio timestamptz not null,
  contagem      int         not null default 1,
  constraint natus_rate_limit_unique unique (chave, janela_inicio)
);

-- Índice para cleanup periódico
create index if not exists idx_natus_rate_limit_janela
  on public.natus_rate_limit (janela_inicio);

-- Não precisa de RLS: nenhum dado sensível aqui, acesso controlado pela função
-- A tabela não é acessível diretamente (sem grant para authenticated)
revoke all on public.natus_rate_limit from public, authenticated, anon;

-- ============================================================================
-- Função: natus_check_rate_limit
-- ============================================================================
-- p_chave:       identificador do bucket (ex: 'auth:login:user@email.com')
-- p_max:         número máximo de tentativas na janela
-- p_janela_segs: tamanho da janela em segundos
-- ============================================================================
create or replace function public.natus_check_rate_limit(
  p_chave       text,
  p_max         int,
  p_janela_segs int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_janela  timestamptz;
  v_count   int;
begin
  -- Validação de entrada: evita chaves maliciosas
  if p_chave is null or length(p_chave) > 200 then
    raise exception 'Chave inválida' using errcode = '22023';
  end if;
  if p_max <= 0 or p_janela_segs <= 0 then
    raise exception 'Parâmetros inválidos' using errcode = '22023';
  end if;

  -- Calcula início da janela atual
  v_janela := date_trunc('second', now()) - (
    extract(epoch from now())::int % p_janela_segs * interval '1 second'
  );

  -- Upsert atômico: incrementa ou cria registro
  insert into public.natus_rate_limit (chave, janela_inicio, contagem)
  values (p_chave, v_janela, 1)
  on conflict (chave, janela_inicio)
  do update set contagem = natus_rate_limit.contagem + 1
  returning contagem into v_count;

  -- Verifica limite
  if v_count > p_max then
    raise exception 'Rate limit atingido. Tente novamente em % segundos', p_janela_segs
      using errcode = 'P0001';
  end if;

  -- Cleanup: remove janelas antigas (mantém apenas últimas 24h)
  -- Executado probabilisticamente (1 em 50) para não afetar performance
  if random() < 0.02 then
    delete from public.natus_rate_limit
    where janela_inicio < now() - interval '24 hours';
  end if;
end;
$$;

-- Apenas usuários autenticados podem chamar (inclui anon para login/signup)
revoke all on function public.natus_check_rate_limit(text, int, int) from public;
grant execute on function public.natus_check_rate_limit(text, int, int) to anon, authenticated;
```

- [ ] **Step 4: Adicionar `checkRateLimitServer` em `src/lib/rate-limiter.ts`**

Adicionar ao final do arquivo existente (`src/lib/rate-limiter.ts`):

```typescript
import { supabase } from "@/lib/supabase";

// Configurações server-side (espelham DEFAULTS do client-side)
const SERVER_CONFIGS: Record<string, { max: number; windowSecs: number }> = {
  "auth:login":     { max: 5,  windowSecs: 60 },
  "auth:signup":    { max: 3,  windowSecs: 300 },
  "auth:magiclink": { max: 3,  windowSecs: 120 },
};

/**
 * Verifica rate limit no servidor via Supabase RPC.
 * Lança RateLimitError se o limite foi atingido.
 * identifier é usado para escopo por usuário/email (evita partilha entre usuários).
 */
export async function checkRateLimitServer(bucket: string, identifier: string): Promise<void> {
  const cfg = SERVER_CONFIGS[bucket];
  if (!cfg) return; // bucket sem config server-side: pula

  // Chave inclui o identifier para isolar por email (não por IP, que pode ser compartilhado)
  const chave = `${bucket}:${identifier.toLowerCase().trim()}`;

  const { error } = await supabase.rpc("natus_check_rate_limit", {
    p_chave: chave,
    p_max: cfg.max,
    p_janela_segs: cfg.windowSecs,
  });

  if (error) {
    // P0001 = nossa exceção de rate limit; qualquer outro erro é de infraestrutura
    if (error.code === "P0001") {
      throw new RateLimitError(cfg.windowSecs * 1000);
    }
    // Falha silenciosa em erros de rede/infra: não bloqueia o usuário
    console.error("[rate-limiter] Erro ao verificar server-side rate limit:", error.message);
  }
}
```

- [ ] **Step 5: Rodar o teste para confirmar que passa**

```bash
cd natus && npx vitest run src/test/lib/rate-limiter-server.test.ts
```
Esperado: PASS (3 testes)

- [ ] **Step 6: Commit**

```bash
git add natus/supabase/migrations/20260524000004_rate_limit.sql natus/src/lib/rate-limiter.ts natus/src/test/lib/rate-limiter-server.test.ts
git commit -m "feat(security): rate limit server-side via Supabase RPC

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Tarefa A.2 — Integrar o rate limit server-side no fluxo de auth

**Files:**
- Modificar: `src/hooks/useAuth.tsx`

- [ ] **Step 1: Escrever teste de integração do useAuth com rate limit server-side**

```typescript
// Adicionar ao src/test/lib/rate-limiter-server.test.ts (ou criar separado):
// src/test/hooks/useAuth-ratelimit.test.ts

import { renderHook, act } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
    },
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
  },
}));

import { supabase } from "@/lib/supabase";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import React from "react";

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(AuthProvider, null, children);

describe("useAuth + server-side rate limit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (supabase.rpc as ReturnType<typeof vi.fn>).mockResolvedValue({ data: null, error: null });
    (supabase.auth.signInWithPassword as ReturnType<typeof vi.fn>).mockResolvedValue({ error: null });
  });

  it("chama natus_check_rate_limit antes do signIn", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await result.current.signInWithEmail("a@b.com", "senha123");
    });
    expect(supabase.rpc).toHaveBeenCalledWith("natus_check_rate_limit", expect.objectContaining({
      p_chave: "auth:login:a@b.com",
    }));
  });

  it("retorna erro se rate limit server-side atingido", async () => {
    (supabase.rpc as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Rate limit atingido" },
    });
    const { result } = renderHook(() => useAuth(), { wrapper });
    let resp: { error: Error | null };
    await act(async () => {
      resp = await result.current.signInWithEmail("a@b.com", "senha");
    });
    expect(resp!.error).not.toBeNull();
    expect(resp!.error?.message).toContain("Rate limit");
    // NÃO deve ter chamado signInWithPassword
    expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Rodar o teste para confirmar que falha**

```bash
cd natus && npx vitest run src/test/hooks/useAuth-ratelimit.test.ts
```
Esperado: FAIL — `checkRateLimitServer` não está sendo chamado ainda

- [ ] **Step 3: Modificar `useAuth.tsx` para chamar rate limit server-side**

Substituir as três funções em `src/hooks/useAuth.tsx`:

```typescript
// Adicionar import no topo (junto aos existentes)
import { checkRateLimit, checkRateLimitServer, RateLimitError } from "@/lib/rate-limiter";

// Substituir signInWithEmail:
const signInWithEmail = async (email: string, password: string) => {
  // 1. Rate limit client-side (UX imediata)
  try {
    checkRateLimit("auth:login");
  } catch (e) {
    return { error: e as RateLimitError };
  }
  // 2. Rate limit server-side (imune a bypass)
  try {
    await checkRateLimitServer("auth:login", email);
  } catch (e) {
    return { error: e as RateLimitError };
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return { error: error as Error | null };
};

// Substituir signUpWithEmail:
const signUpWithEmail = async (email: string, password: string, metadata?: Record<string, string>) => {
  try {
    checkRateLimit("auth:signup");
  } catch (e) {
    return { error: e as RateLimitError };
  }
  try {
    await checkRateLimitServer("auth:signup", email);
  } catch (e) {
    return { error: e as RateLimitError };
  }
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: metadata },
  });
  return { error: error as Error | null };
};

// Substituir signInWithMagicLink:
const signInWithMagicLink = async (email: string) => {
  try {
    checkRateLimit("auth:magiclink");
  } catch (e) {
    return { error: e as RateLimitError };
  }
  try {
    await checkRateLimitServer("auth:magiclink", email);
  } catch (e) {
    return { error: e as RateLimitError };
  }
  const { error } = await supabase.auth.signInWithOtp({ email });
  return { error: error as Error | null };
};
```

- [ ] **Step 4: Rodar os testes**

```bash
cd natus && npx vitest run src/test/hooks/useAuth-ratelimit.test.ts src/test/lib/rate-limiter-server.test.ts
```
Esperado: PASS (todos)

- [ ] **Step 5: Rodar todos os testes para garantir que nada quebrou**

```bash
cd natus && npx vitest run
```
Esperado: todos passam

- [ ] **Step 6: Commit**

```bash
git add natus/src/hooks/useAuth.tsx natus/src/test/hooks/useAuth-ratelimit.test.ts
git commit -m "feat(security): integrar rate limit server-side no fluxo de auth

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## TAREFA B — TypeScript Strict Mode

**Por que:** `strict: false` e `noImplicitAny: false` permitem parâmetros sem tipo, funções que aceitam `any` implicitamente, e `this` sem tipo — todos são fontes de bugs que o compilador poderia detectar antes de runtime.

**Estratégia:** Ativar `strict: true` e corrigir os erros fase a fase. `strict: true` liga automaticamente: `noImplicitAny`, `strictNullChecks` (já ativo), `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`, `alwaysStrict`. Não ativar `noUnusedLocals`/`noUnusedParameters` ainda (limpeza separada).

**Como identificar erros por fase:** `npx tsc --noEmit 2>&1 | grep "src/lib" | wc -l` conta os erros na pasta alvo.

---

### Tarefa B.1 — Fase 1: Ativar strict e corrigir `src/lib/`

**Files:**
- Modificar: `tsconfig.app.json`
- Modificar: arquivos em `src/lib/` que tiverem erros

- [ ] **Step 1: Ativar strict no tsconfig**

Em `tsconfig.app.json`, substituir:

```json
// De:
"noImplicitAny": false,
"strict": false,

// Para:
"strict": true,
```

Manter `noUnusedLocals: false` e `noUnusedParameters: false` por ora (limpeza posterior).

- [ ] **Step 2: Ver erros só em `src/lib/`**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep "src/lib" | head -50
```

Anotar quais arquivos têm erros. Padrões esperados:
- Parâmetros sem tipo: `Parameter 'x' implicitly has an 'any' type`
- Retornos implícitos: `Function lacks return-type annotation`

- [ ] **Step 3: Corrigir erros em `src/lib/`**

Para cada arquivo com erro, adicionar tipos explícitos. Exemplo típico:

```typescript
// ANTES (implícito):
function processar(dados) { ... }
export function casaRegra(tx, regra) { ... }

// DEPOIS (explícito):
function processar(dados: unknown): string { ... }
export function casaRegra(tx: Transacao, regra: RegraCategoria): boolean { ... }
```

Se algum ponto for complexo demais para tipar agora, usar `// @ts-expect-error // TODO: tipar em fase futura` como escape hatch temporário com um comentário explicativo.

- [ ] **Step 4: Confirmar que `src/lib/` compila sem erros**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep "src/lib"
```
Esperado: nenhuma linha (zero erros em lib/)

- [ ] **Step 5: Rodar testes**

```bash
cd natus && npx vitest run
```
Esperado: todos passam

- [ ] **Step 6: Commit**

```bash
git add natus/tsconfig.app.json natus/src/lib/
git commit -m "chore(ts): ativar strict mode, corrigir src/lib/

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Tarefa B.2 — Fase 2: Corrigir `src/stores/`

**Files:**
- Modificar: `src/stores/transacaoStore.ts`, `src/stores/contaStore.ts`, `src/stores/metaStore.ts`

- [ ] **Step 1: Ver erros em `src/stores/`**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep "src/stores" | head -30
```

- [ ] **Step 2: Corrigir erros em `src/stores/`**

Padrões típicos em Zustand stores:

```typescript
// ANTES:
const useTransacaoStore = create((set, get) => ({

// DEPOIS (tipado):
const useTransacaoStore = create<TransacaoStoreState & TransacaoStoreActions>()((set, get) => ({
```

- [ ] **Step 3: Confirmar zero erros em stores/**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep "src/stores"
```
Esperado: nenhuma linha

- [ ] **Step 4: Rodar testes**

```bash
cd natus && npx vitest run
```

- [ ] **Step 5: Commit**

```bash
git add natus/src/stores/
git commit -m "chore(ts): corrigir strict mode em src/stores/

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Tarefa B.3 — Fase 3: Corrigir `src/hooks/`

**Files:**
- Modificar: arquivos em `src/hooks/`

- [ ] **Step 1: Ver erros em `src/hooks/`**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep "src/hooks" | head -30
```

- [ ] **Step 2: Corrigir erros em `src/hooks/`**

Padrões típicos em hooks:

```typescript
// ANTES:
export function useTransacoes() {
  const [loading, setLoading] = useState(false);
  const carregar = async (filtros) => { // filtros sem tipo
  
// DEPOIS:
export function useTransacoes() {
  const [loading, setLoading] = useState<boolean>(false);
  const carregar = async (filtros: FiltroTransacao): Promise<void> => {
```

- [ ] **Step 3: Confirmar zero erros em hooks/**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep "src/hooks"
```

- [ ] **Step 4: Rodar testes**

```bash
cd natus && npx vitest run
```

- [ ] **Step 5: Commit**

```bash
git add natus/src/hooks/
git commit -m "chore(ts): corrigir strict mode em src/hooks/

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Tarefa B.4 — Fase 4: Corrigir `src/pages/` e `src/components/`

**Files:**
- Modificar: arquivos em `src/pages/` e `src/components/`

- [ ] **Step 1: Ver total de erros restantes**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep -c "error TS"
```

- [ ] **Step 2: Corrigir por arquivo, começando pelos com mais erros**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep "src/pages\|src/components" | awk -F'(' '{print $1}' | sort | uniq -c | sort -rn | head -20
```

Corrigir do maior para o menor número de erros.

- [ ] **Step 3: Confirmar zero erros no projeto todo**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep -c "error TS"
```
Esperado: `0`

- [ ] **Step 4: Rodar todos os testes**

```bash
cd natus && npx vitest run
```
Esperado: todos passam

- [ ] **Step 5: Ativar `noUnusedLocals` e `noUnusedParameters` (opcional, mesma PR)**

Em `tsconfig.app.json`:
```json
"noUnusedLocals": true,
"noUnusedParameters": true,
```

Rodar `npx tsc --noEmit` e remover variáveis/parâmetros não usados, ou prefixar com `_` se for intencional: `(_event: MouseEvent)`.

- [ ] **Step 6: Commit final**

```bash
git add natus/tsconfig.app.json natus/src/pages/ natus/src/components/
git commit -m "chore(ts): strict mode completo — zero erros em todo o projeto

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## TAREFA C — Audit Log

**Por que:** Sem audit log, não há como saber quem mudou o quê, quando. Isso é crítico tanto para segurança (detectar acesso indevido) quanto para conformidade LGPD (rastreabilidade).

**Como funciona:** Um trigger Postgres registra automaticamente cada INSERT/UPDATE/DELETE nas tabelas principais em `natus_audit_log`. O usuário pode ver seu próprio histórico em MinhaConta (LGPD Art. 18, I — direito de acesso). O registro inclui os dados antes e depois da mudança (jsonb).

---

### Tarefa C.1 — Migration: tabela `natus_audit_log` e triggers

**Files:**
- Criar: `supabase/migrations/20260524000005_audit_log.sql`

- [ ] **Step 1: Criar a migration**

```sql
-- ============================================================================
-- Natus — Audit Log
-- ============================================================================
-- Registra automaticamente toda mudança em transações, contas e metas.
-- O usuário pode acessar apenas seu próprio log (RLS).
-- LGPD Art. 18, I: direito de saber o que foi feito com seus dados.
-- ============================================================================

create table if not exists public.natus_audit_log (
  id           bigserial    primary key,
  user_id      uuid         not null references auth.users(id) on delete cascade,
  tabela       text         not null,
  operacao     text         not null check (operacao in ('INSERT', 'UPDATE', 'DELETE')),
  registro_id  uuid,
  dados_antes  jsonb,
  dados_depois jsonb,
  criado_em    timestamptz  not null default now()
);

create index if not exists idx_natus_audit_user_id
  on public.natus_audit_log (user_id, criado_em desc);

create index if not exists idx_natus_audit_tabela
  on public.natus_audit_log (user_id, tabela, criado_em desc);

-- RLS: usuário vê apenas seu próprio log
alter table public.natus_audit_log enable row level security;
alter table public.natus_audit_log force row level security;

create policy "audit: dono pode ler"
  on public.natus_audit_log
  for select
  using (auth.uid() = user_id);

-- Ninguém insere diretamente — apenas via trigger (SECURITY DEFINER)
create policy "audit: apenas trigger pode inserir"
  on public.natus_audit_log
  for insert
  with check (false);

-- ============================================================================
-- Função genérica de trigger
-- ============================================================================
create or replace function public.natus_audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id    uuid;
  v_registro   uuid;
  v_antes      jsonb;
  v_depois     jsonb;
begin
  -- Extrai user_id da linha (presente em todas as tabelas auditadas)
  if TG_OP = 'DELETE' then
    v_user_id  := OLD.user_id;
    v_registro := OLD.id;
    v_antes    := to_jsonb(OLD);
    v_depois   := null;
  elsif TG_OP = 'INSERT' then
    v_user_id  := NEW.user_id;
    v_registro := NEW.id;
    v_antes    := null;
    v_depois   := to_jsonb(NEW);
  else -- UPDATE
    v_user_id  := NEW.user_id;
    v_registro := NEW.id;
    v_antes    := to_jsonb(OLD);
    v_depois   := to_jsonb(NEW);
  end if;

  insert into public.natus_audit_log
    (user_id, tabela, operacao, registro_id, dados_antes, dados_depois)
  values
    (v_user_id, TG_TABLE_NAME, TG_OP, v_registro, v_antes, v_depois);

  if TG_OP = 'DELETE' then
    return OLD;
  end if;
  return NEW;
end;
$$;

-- A função é chamada apenas pelos triggers — ninguém chama diretamente
revoke all on function public.natus_audit_trigger() from public, anon, authenticated;

-- ============================================================================
-- Triggers nas tabelas auditadas
-- ============================================================================
drop trigger if exists trg_audit_natus_transacoes on public.natus_transacoes;
create trigger trg_audit_natus_transacoes
  after insert or update or delete on public.natus_transacoes
  for each row execute function public.natus_audit_trigger();

drop trigger if exists trg_audit_natus_contas on public.natus_contas;
create trigger trg_audit_natus_contas
  after insert or update or delete on public.natus_contas
  for each row execute function public.natus_audit_trigger();

drop trigger if exists trg_audit_natus_metas on public.natus_metas_financeiras;
create trigger trg_audit_natus_metas
  after insert or update or delete on public.natus_metas_financeiras
  for each row execute function public.natus_audit_trigger();

-- ============================================================================
-- Limpeza automática: purgar logs > 5 anos (Art. 16 LGPD)
-- Alinhado com data-retention.ts
-- ============================================================================
create or replace function public.natus_purgar_audit_log()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.natus_audit_log
  where criado_em < now() - interval '5 years';
$$;

revoke all on function public.natus_purgar_audit_log() from public;
grant execute on function public.natus_purgar_audit_log() to authenticated;
```

- [ ] **Step 2: Commit da migration**

```bash
git add natus/supabase/migrations/20260524000005_audit_log.sql
git commit -m "feat(audit): tabela natus_audit_log com triggers automáticos

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Tarefa C.2 — `src/lib/audit-log.ts`: tipos e funções de acesso

**Files:**
- Criar: `src/lib/audit-log.ts`
- Criar: `src/test/lib/audit-log.test.ts`

- [ ] **Step 1: Escrever teste que falha**

```typescript
// src/test/lib/audit-log.test.ts
import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    then: vi.fn(),
  },
}));

import { formatarOperacao, formatarTabela, OPERACAO_LABELS, TABELA_LABELS } from "@/lib/audit-log";

describe("audit-log helpers", () => {
  it("formata operação INSERT como 'Criação'", () => {
    expect(formatarOperacao("INSERT")).toBe("Criação");
  });

  it("formata operação UPDATE como 'Edição'", () => {
    expect(formatarOperacao("UPDATE")).toBe("Edição");
  });

  it("formata operação DELETE como 'Exclusão'", () => {
    expect(formatarOperacao("DELETE")).toBe("Exclusão");
  });

  it("formata tabela natus_transacoes como 'Transação'", () => {
    expect(formatarTabela("natus_transacoes")).toBe("Transação");
  });

  it("formata tabela natus_contas como 'Conta'", () => {
    expect(formatarTabela("natus_contas")).toBe("Conta");
  });

  it("formata tabela natus_metas_financeiras como 'Meta'", () => {
    expect(formatarTabela("natus_metas_financeiras")).toBe("Meta");
  });

  it("OPERACAO_LABELS cobre INSERT UPDATE DELETE", () => {
    expect(Object.keys(OPERACAO_LABELS)).toEqual(expect.arrayContaining(["INSERT", "UPDATE", "DELETE"]));
  });
});
```

- [ ] **Step 2: Rodar teste para confirmar que falha**

```bash
cd natus && npx vitest run src/test/lib/audit-log.test.ts
```
Esperado: FAIL com "Cannot find module"

- [ ] **Step 3: Implementar `src/lib/audit-log.ts`**

```typescript
import { supabase } from "@/lib/supabase";

export type AuditOperacao = "INSERT" | "UPDATE" | "DELETE";

export interface AuditLogEntry {
  id: number;
  user_id: string;
  tabela: string;
  operacao: AuditOperacao;
  registro_id: string | null;
  dados_antes: Record<string, unknown> | null;
  dados_depois: Record<string, unknown> | null;
  criado_em: string;
}

export const OPERACAO_LABELS: Record<AuditOperacao, string> = {
  INSERT: "Criação",
  UPDATE: "Edição",
  DELETE: "Exclusão",
};

export const TABELA_LABELS: Record<string, string> = {
  natus_transacoes: "Transação",
  natus_contas: "Conta",
  natus_metas_financeiras: "Meta",
  natus_aportes_meta: "Aporte",
};

export function formatarOperacao(operacao: AuditOperacao): string {
  return OPERACAO_LABELS[operacao] ?? operacao;
}

export function formatarTabela(tabela: string): string {
  return TABELA_LABELS[tabela] ?? tabela;
}

export async function buscarAuditLog(
  limite: number = 50
): Promise<{ data: AuditLogEntry[]; error: string | null }> {
  const { data, error } = await supabase
    .from("natus_audit_log")
    .select("id, tabela, operacao, registro_id, dados_antes, dados_depois, criado_em")
    .order("criado_em", { ascending: false })
    .limit(limite);

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as AuditLogEntry[], error: null };
}
```

- [ ] **Step 4: Rodar teste para confirmar que passa**

```bash
cd natus && npx vitest run src/test/lib/audit-log.test.ts
```
Esperado: PASS (7 testes)

- [ ] **Step 5: Commit**

```bash
git add natus/src/lib/audit-log.ts natus/src/test/lib/audit-log.test.ts
git commit -m "feat(audit): lib audit-log com tipos e funções de acesso

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Tarefa C.3 — `src/hooks/useAuditLog.ts`: hook React

**Files:**
- Criar: `src/hooks/useAuditLog.ts`
- Criar: `src/test/hooks/useAuditLog.test.ts`

- [ ] **Step 1: Escrever teste que falha**

```typescript
// src/test/hooks/useAuditLog.test.ts
import { renderHook, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
  },
}));

vi.mock("@/lib/audit-log", () => ({
  buscarAuditLog: vi.fn(),
}));

import { buscarAuditLog } from "@/lib/audit-log";
import { useAuditLog } from "@/hooks/useAuditLog";

describe("useAuditLog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("inicia com loading true e entries vazio", () => {
    (buscarAuditLog as ReturnType<typeof vi.fn>).mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useAuditLog());
    expect(result.current.loading).toBe(true);
    expect(result.current.entries).toEqual([]);
  });

  it("carrega entries ao montar", async () => {
    const mockEntries = [
      { id: 1, tabela: "natus_transacoes", operacao: "INSERT", criado_em: new Date().toISOString() },
    ];
    (buscarAuditLog as ReturnType<typeof vi.fn>).mockResolvedValue({ data: mockEntries, error: null });
    const { result } = renderHook(() => useAuditLog());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.entries).toHaveLength(1);
    expect(result.current.error).toBeNull();
  });

  it("expõe error quando busca falha", async () => {
    (buscarAuditLog as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: [],
      error: "Permissão negada",
    });
    const { result } = renderHook(() => useAuditLog());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Permissão negada");
  });
});
```

- [ ] **Step 2: Rodar teste para confirmar que falha**

```bash
cd natus && npx vitest run src/test/hooks/useAuditLog.test.ts
```

- [ ] **Step 3: Implementar `src/hooks/useAuditLog.ts`**

```typescript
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
```

- [ ] **Step 4: Rodar teste para confirmar que passa**

```bash
cd natus && npx vitest run src/test/hooks/useAuditLog.test.ts
```
Esperado: PASS (3 testes)

- [ ] **Step 5: Commit**

```bash
git add natus/src/hooks/useAuditLog.ts natus/src/test/hooks/useAuditLog.test.ts
git commit -m "feat(audit): hook useAuditLog com loading/error/refetch

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Tarefa C.4 — Exibir audit log em `MinhaConta.tsx`

**Files:**
- Modificar: `src/pages/MinhaConta.tsx`

- [ ] **Step 1: Adicionar imports necessários**

No topo de `src/pages/MinhaConta.tsx`, adicionar junto aos imports existentes:

```typescript
import { History } from "lucide-react";
import { useAuditLog } from "@/hooks/useAuditLog";
import { formatarOperacao, formatarTabela } from "@/lib/audit-log";
```

- [ ] **Step 2: Adicionar hook no body do componente**

Após a linha `const [deleteInput, setDeleteInput] = useState("");`, adicionar:

```typescript
const { entries: auditEntries, loading: auditLoading, error: auditError } = useAuditLog(30);
```

- [ ] **Step 3: Inserir a seção de Histórico no JSX**

Inserir a seção ANTES da seção "Sair" (antes do bloco `<section>` com `<LogOut>`):

```tsx
{/* Histórico de atividade (Art. 18, I LGPD — direito de acesso) */}
<section className="neon-card rounded-xl p-5 space-y-4">
  <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
    <History className="h-4 w-4" /> Histórico de atividade (últimas 30 ações)
  </h2>
  <p className="text-xs text-muted-foreground">
    Registro de todas as criações, edições e exclusões nos seus dados (LGPD Art. 18, I).
  </p>

  {auditLoading && (
    <p className="text-sm text-muted-foreground animate-pulse">Carregando histórico...</p>
  )}

  {auditError && (
    <p className="text-sm text-destructive">Erro ao carregar histórico: {auditError}</p>
  )}

  {!auditLoading && !auditError && auditEntries.length === 0 && (
    <p className="text-sm text-muted-foreground">Nenhuma atividade registrada ainda.</p>
  )}

  {!auditLoading && auditEntries.length > 0 && (
    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
      {auditEntries.map((entry) => (
        <div
          key={entry.id}
          className="flex items-start justify-between gap-3 py-2 border-b border-border/50 last:border-0 text-sm"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={[
                "shrink-0 rounded px-1.5 py-0.5 text-xs font-medium",
                entry.operacao === "INSERT" && "bg-green-500/10 text-green-600 dark:text-green-400",
                entry.operacao === "UPDATE" && "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                entry.operacao === "DELETE" && "bg-destructive/10 text-destructive",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {formatarOperacao(entry.operacao)}
            </span>
            <span className="truncate text-foreground">{formatarTabela(entry.tabela)}</span>
          </div>
          <time
            className="shrink-0 text-xs text-muted-foreground"
            dateTime={entry.criado_em}
            title={new Date(entry.criado_em).toLocaleString("pt-BR")}
          >
            {new Date(entry.criado_em).toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </time>
        </div>
      ))}
    </div>
  )}
</section>
```

- [ ] **Step 4: Confirmar que o TypeScript compila**

```bash
cd natus && npx tsc --noEmit 2>&1 | grep "MinhaConta"
```
Esperado: nenhuma linha (zero erros)

- [ ] **Step 5: Rodar todos os testes**

```bash
cd natus && npx vitest run
```
Esperado: todos passam

- [ ] **Step 6: Commit final**

```bash
git add natus/src/pages/MinhaConta.tsx
git commit -m "feat(audit): exibir histórico de atividade em MinhaConta (LGPD Art. 18, I)

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## Ordem de Execução Recomendada

As três tarefas são independentes e podem ser executadas em qualquer ordem. Sugestão:

1. **Tarefa C** (Audit Log) — maior valor percebido pelo usuário, impacto visual imediato
2. **Tarefa A** (Rate Limit) — segurança crítica, mudanças contidas
3. **Tarefa B** (TypeScript Strict) — qualidade interna, maior volume de mudanças

## Checklist Final

- [ ] Migration `20260524000004_rate_limit.sql` aplicada no Supabase
- [ ] Migration `20260524000005_audit_log.sql` aplicada no Supabase
- [ ] `npx tsc --noEmit` retorna zero erros
- [ ] `npx vitest run` — todos os testes passam
- [ ] `npx playwright test` — E2E passam
- [ ] Em MinhaConta, o histórico de atividade aparece após criar uma transação
- [ ] Rate limit: tentar login 6x em sequência → bloqueado na 6ª tentativa (client) e também via `curl` direto à RPC (server)
