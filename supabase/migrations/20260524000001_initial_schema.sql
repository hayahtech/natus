-- ============================================================================
-- Natus — Schema inicial (espelho do estado atual em produção)
-- ============================================================================
-- Baseado em src/integrations/supabase/types.ts.
-- Se o banco já contém estas tabelas (provável), aplicar apenas em ambientes
-- novos. Em prod, marcar como aplicada manualmente:
--   supabase migration repair --status applied 20260524000001
-- ============================================================================

-- Extensão usada por gen_random_uuid()
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tabela: natus_contas
-- ---------------------------------------------------------------------------
create table if not exists public.natus_contas (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  banco        text not null,
  nome         text not null,
  tipo         text not null,
  saldo        numeric(14, 2) not null default 0,
  cor          text not null default '#6366f1',
  letra        text not null default 'A',
  ultima_sync  timestamptz not null default now(),
  ativa        boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_natus_contas_user_id on public.natus_contas(user_id);

-- ---------------------------------------------------------------------------
-- Tabela: natus_transacoes
-- ---------------------------------------------------------------------------
create table if not exists public.natus_transacoes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  data        date not null,
  descricao   text not null,
  categoria   text not null,
  conta       text not null,
  tipo        text not null check (tipo in ('entrada', 'saida', 'transferencia')),
  valor       numeric(14, 2) not null,
  status      text not null default 'efetivada',
  observacao  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_natus_transacoes_user_id on public.natus_transacoes(user_id);
create index if not exists idx_natus_transacoes_user_data on public.natus_transacoes(user_id, data desc);

-- ---------------------------------------------------------------------------
-- Tabela: natus_metas_financeiras
-- ---------------------------------------------------------------------------
create table if not exists public.natus_metas_financeiras (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  nome           text not null,
  emoji          text not null default '🎯',
  categoria      text not null,
  valor_alvo     numeric(14, 2) not null,
  valor_atual    numeric(14, 2) not null default 0,
  data_alvo      date not null,
  prioridade     text not null default 'media',
  cor            text not null default '#6366f1',
  instrumento    text not null default 'poupanca',
  aporte_mensal  numeric(14, 2) not null default 0,
  observacao     text,
  status         text not null default 'ativa',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists idx_natus_metas_user_id on public.natus_metas_financeiras(user_id);

-- ---------------------------------------------------------------------------
-- Tabela: natus_aportes_meta
-- ---------------------------------------------------------------------------
create table if not exists public.natus_aportes_meta (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  meta_id     uuid not null references public.natus_metas_financeiras(id) on delete cascade,
  data        date not null,
  valor       numeric(14, 2) not null,
  instrumento text not null default 'poupanca',
  observacao  text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_natus_aportes_user_id on public.natus_aportes_meta(user_id);
create index if not exists idx_natus_aportes_meta_id on public.natus_aportes_meta(meta_id);

-- ---------------------------------------------------------------------------
-- Trigger genérico para updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_natus_contas_updated_at on public.natus_contas;
create trigger trg_natus_contas_updated_at
  before update on public.natus_contas
  for each row execute function public.set_updated_at();

drop trigger if exists trg_natus_transacoes_updated_at on public.natus_transacoes;
create trigger trg_natus_transacoes_updated_at
  before update on public.natus_transacoes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_natus_metas_updated_at on public.natus_metas_financeiras;
create trigger trg_natus_metas_updated_at
  before update on public.natus_metas_financeiras
  for each row execute function public.set_updated_at();
