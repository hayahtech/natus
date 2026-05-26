# Arquitetura — Natus

Visao de alto nivel de como as camadas se conectam.

## C4 Level 1 — Contexto do Sistema

Quem usa o Natus e com quais sistemas ele se integra.

```mermaid
C4Context
    title Natus — Diagrama de Contexto

    Person(usuario, "Usuario", "Pessoa fisica que gerencia suas financas pessoais")

    System(natus, "Natus", "Aplicativo PWA de gestao financeira pessoal")

    System_Ext(supabase, "Supabase Cloud", "PostgreSQL + Auth + RLS + Edge Functions")
    System_Ext(pwa_cache, "Browser Cache", "Service Worker + IndexedDB para offline")

    Rel(usuario, natus, "Usa via browser/PWA", "HTTPS")
    Rel(natus, supabase, "Dados, autenticacao, RPCs", "HTTPS/WSS")
    Rel(natus, pwa_cache, "Persiste fila offline", "IndexedDB API")
```

## C4 Level 2 — Containers

Os grandes blocos tecnico dentro do sistema.

```mermaid
C4Container
    title Natus — Diagrama de Containers

    Person(usuario, "Usuario")

    Container_Boundary(frontend, "Frontend (SPA)") {
        Container(spa, "React SPA", "React 18, TypeScript 5.8, Vite 6", "Interface do usuario com lazy-loading por rota")
        Container(sw, "Service Worker", "Workbox/vite-plugin-pwa", "Cache offline, background sync")
        Container(idb, "IndexedDB", "fake-indexeddb (dev)", "Fila de operacoes offline")
    }

    Container_Boundary(backend, "Backend (Supabase)") {
        ContainerDb(pg, "PostgreSQL", "Supabase Postgres", "5 tabelas natus_*, RLS, triggers de audit")
        Container(auth, "Supabase Auth", "GoTrue", "JWT, email/senha, magic link")
        Container(rpc, "RPCs", "PL/pgSQL", "rate_limit, incrementar_meta, purgar_audit")
    }

    Rel(usuario, spa, "Navega", "Browser")
    Rel(spa, sw, "Registra + intercepta fetch")
    Rel(spa, idb, "Enfileira ops offline")
    Rel(spa, auth, "Login/signup", "HTTPS")
    Rel(spa, pg, "CRUD via PostgREST", "HTTPS")
    Rel(spa, rpc, "Rate limit, metas", "HTTPS")
    Rel(pg, pg, "Triggers → audit_log")
```

## C4 Level 3 — Componentes (Frontend)

Detalhamento das camadas internas do SPA.

```mermaid
C4Component
    title Natus Frontend — Componentes

    Container_Boundary(spa, "React SPA") {
        Component(pages, "Pages", "React lazy", "18 paginas financeiras + 3 relatorios + Dashboard")
        Component(components, "Components", "Shadcn/Radix", "45+ componentes reutilizaveis, DataTable, HeroCard, Charts")
        Component(hooks, "Hooks Layer", "React hooks", "useTransacoes, useContas, useMetas, useAuth, useAuditLog")
        Component(zustand, "Zustand Stores", "Zustand 5", "transacaoStore, contaStore, metaStore — estado derivado")
        Component(rq, "React Query", "TanStack v5", "Cache do servidor, refetch, mutations, stale/fresh")
        Component(api, "API Layer", "TypeScript", "transacoesApi, contasApi + mappers (DB ↔ App)")
        Component(lib, "Lib", "TypeScript", "supabase client, rate-limiter, validators, schemas Zod, format")
    }

    ContainerDb(pg, "Supabase PostgreSQL")

    Rel(pages, hooks, "Consome dados via")
    Rel(pages, components, "Renderiza com")
    Rel(hooks, rq, "Fetch + mutations")
    Rel(hooks, zustand, "Sync estado derivado")
    Rel(rq, api, "Chama")
    Rel(api, lib, "Usa supabase client + mappers")
    Rel(lib, pg, "PostgREST / RPCs", "HTTPS")
```

## Fluxo de Dados (sequencia simplificada)

```mermaid
sequenceDiagram
    participant U as Usuario
    participant P as Page
    participant H as Hook (useTransacoes)
    participant RQ as React Query
    participant API as transacoesApi
    participant SB as Supabase (PostgREST)
    participant DB as PostgreSQL
    participant AL as Audit Trigger

    U->>P: Cria transacao no form
    P->>H: mutation.mutate(dados)
    H->>RQ: useMutation → onMutate
    RQ->>API: transacoesApi.criar(dados)
    API->>SB: supabase.from('natus_transacoes').insert()
    SB->>DB: INSERT com RLS check (auth.uid())
    DB->>AL: AFTER INSERT trigger
    AL->>DB: INSERT em natus_audit_log
    DB-->>SB: row inserida
    SB-->>API: { data, error: null }
    API-->>RQ: Transacao mapeada
    RQ-->>H: onSuccess → invalidateQueries
    H->>RQ: refetch lista
    RQ-->>P: dados atualizados
    P-->>U: UI atualizada
```

## Camadas

### 1. UI (Pages + Components)

- **Pages** consomem hooks e renderizam dados
- **Components** sao reutilizaveis e nao fazem fetch direto
- Lazy-loading via `React.lazy()` com code-splitting por rota
- Fallback com Skeleton durante carregamento

### 2. State Management (dupla camada)

| Camada | Responsabilidade | Persistencia |
|--------|-----------------|--------------|
| **Zustand** | Estado derivado (totais, filtros ativos, UI state) | Em memoria |
| **React Query** | Cache do servidor, refetch, stale/fresh, mutations | Em memoria (cache 5min) |

**Como sincronizam:** Os hooks (`useTransacoes`, etc.) usam React Query para fetch e, no `onSuccess`, atualizam o Zustand store. Componentes leem do Zustand para derivados (totalReceitas, saldo) e do RQ para listas.

### 3. API Layer (`src/api/`)

- SDK type-safe que encapsula chamadas ao Supabase
- **Mappers** (`transacaoFromRow`, `transacaoToRow`) convertem entre formato DB e formato app
- Filtros encadeaveis via query builder do Supabase

### 4. Backend (Supabase)

| Recurso | Uso |
|---------|-----|
| **PostgreSQL** | Armazenamento (5 tabelas natus_*) |
| **Auth** | Login email/senha, magic link, session JWT |
| **RLS** | Isolamento por `auth.uid() = user_id` em TODAS as tabelas |
| **RPC** | `natus_check_rate_limit`, `natus_incrementar_valor_meta` |
| **Triggers** | Audit log automatico em INSERT/UPDATE/DELETE |

### 5. Seguranca

```mermaid
flowchart TD
    A[Requisicao do usuario] --> B{Rate Limit Client}
    B -->|OK| C{Rate Limit Server}
    B -->|Bloqueado| X1[Erro: tente em N segundos]
    C -->|OK| D[Supabase Auth - JWT]
    C -->|Bloqueado| X2[Erro: rate limit atingido]
    D -->|Autenticado| E[RLS Policy]
    D -->|Falha| X3[Erro: credenciais invalidas]
    E -->|auth.uid = user_id| F[Query executada]
    E -->|uid diferente| X4[Zero rows retornadas]
    F --> G[Trigger audit_log]
    G --> H[Registro em natus_audit_log]

    style B fill:#fef3c7,stroke:#f59e0b
    style C fill:#fef3c7,stroke:#f59e0b
    style D fill:#dbeafe,stroke:#3b82f6
    style E fill:#dcfce7,stroke:#22c55e
    style G fill:#f3e8ff,stroke:#a855f7
```

| Camada | Onde roda | Bypassavel? | Proposito |
|--------|-----------|-------------|-----------|
| Rate Limit Client | Browser (localStorage) | Sim (DevTools) | UX imediata, sem latencia |
| Rate Limit Server | PostgreSQL (RPC) | Nao | Seguranca real |
| Auth (JWT) | Supabase GoTrue | Nao | Identidade verificada |
| RLS | PostgreSQL (por query) | Nao | Isolamento de dados |
| Audit Trigger | PostgreSQL (AFTER) | Nao | Rastreabilidade LGPD |

### 6. PWA / Offline

- Service Worker via `vite-plugin-pwa` (Workbox)
- Strategy: `autoUpdate` com `skipWaiting`
- Cache: arquivos estaticos (CacheFirst), fontes (StaleWhileRevalidate)
- Fila offline: operacoes enfileiradas em IndexedDB, sync ao reconectar

## Decisoes Arquiteturais

| Decisao | Motivo |
|---------|--------|
| Zustand + React Query (nao Redux) | Separacao clara entre server state e client state, menos boilerplate |
| Supabase (nao API propria) | Backend completo sem manter servidor, RLS nativo, auth pronto |
| Lazy routes (nao eager) | Bundle inicial <100KB, carrega paginas sob demanda |
| Mappers na API layer | Desacoplamento entre schema do banco e tipos do app |
| Rate limit duplo (client+server) | Client para UX rapida, server para seguranca real |
| Audit via trigger (nao app code) | Impossivel esquecer de logar — trigger pega tudo |
| Code-splitting manual (vendor, router, charts, ui) | Chunks preditiveis, cache HTTP eficiente |

## Variaveis de Ambiente

| Variavel | Descricao | Obrigatoria |
|----------|-----------|-------------|
| `VITE_SUPABASE_URL` | URL do projeto Supabase | Sim |
| `VITE_SUPABASE_ANON_KEY` | Chave publica (anon) | Sim |

## Rotas

| Path | Pagina | Lazy |
|------|--------|------|
| `/` | Dashboard | Nao |
| `/login` | Login | Nao |
| `/movimentacoes` | CRUD transacoes | Sim |
| `/contas` | CRUD contas | Sim |
| `/metas` | Metas financeiras | Sim |
| `/investimentos` | Carteira | Sim |
| `/orcamento-familiar` | Orcamento | Sim |
| `/analise-gastos` | Graficos por categoria | Sim |
| `/familia` | Divisao gastos familia | Sim |
| `/relatorios/irpf` | Relatorio IRPF | Sim |
| `/relatorios/doacoes` | Doacoes do exercicio | Sim |
| `/relatorios/gastos-por-pessoa` | Gastos por pessoa | Sim |
| `/minha-conta` | Perfil + Audit Log | Sim |
| `/privacidade` | Politica LGPD | Sim |
