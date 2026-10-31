-- natus_registros: armazenamento dos módulos que eram mock
-- (investimentos, consórcios e família: membros, mesadas, gastos de mesada, eventos, regras de divisão).
--
-- Decisão: tabela única com `dados jsonb` em vez de 7 tabelas tipadas. Esses módulos são de uso
-- pessoal, sem relatório/consulta cruzada no banco, e o formato ainda vai mudar. Quando algum
-- deles precisar de consulta no banco (ex.: IR de investimentos), migra para tabela própria.

create table if not exists public.natus_registros (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo        text not null check (tipo in (
                'investimento', 'consorcio',
                'familia_membro', 'familia_mesada', 'familia_gasto_mesada',
                'familia_evento', 'familia_regra_divisao')),
  dados       jsonb not null check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) <= 65536),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists natus_registros_user_tipo_idx on public.natus_registros (user_id, tipo);

alter table public.natus_registros enable row level security;
alter table public.natus_registros force row level security;

create policy natus_registros_select on public.natus_registros
  for select to authenticated using ((select auth.uid()) = user_id);
create policy natus_registros_insert on public.natus_registros
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy natus_registros_update on public.natus_registros
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy natus_registros_delete on public.natus_registros
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.natus_registros from anon;
grant select, insert, update, delete on public.natus_registros to authenticated;

create or replace function public.natus_registros_touch()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.natus_registros_touch() from public;

create trigger trg_natus_registros_touch
  before update on public.natus_registros
  for each row execute function public.natus_registros_touch();

create trigger trg_audit_natus_registros
  after insert or update or delete on public.natus_registros
  for each row execute function public.natus_audit_trigger();
