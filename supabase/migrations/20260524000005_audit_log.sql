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

-- RLS: usuário vé apenas seu próprio log
alter table public.natus_audit_log enable row level security;
alter table public.natus_audit_log force row level security;

drop policy if exists "audit: dono pode ler" on public.natus_audit_log;
create policy "audit: dono pode ler"
  on public.natus_audit_log
  for select
  using (auth.uid() = user_id);

-- Ninguém insere diretamente — apenas via trigger (SECURITY DEFINER)
drop policy if exists "audit: apenas trigger pode inserir" on public.natus_audit_log;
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
    (v_user_id, TG_TABLE_SCHEMA || '.' || TG_TABLE_NAME, TG_OP, v_registro, v_antes, v_depois);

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
grant execute on function public.natus_purgar_audit_log() to service_role;
