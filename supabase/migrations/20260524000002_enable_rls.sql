-- ============================================================================
-- Natus — RLS (Row Level Security) por tabela
-- ============================================================================
-- Isolamento por usuário (multi-tenant). Cada linha pertence a um auth.uid()
-- e só pode ser lida/modificada pelo dono. Sem políticas, o anon key concede
-- acesso total — esta migration é OBRIGATÓRIA antes de qualquer deploy.
--
-- Padrão adotado: enable RLS + force RLS (impede bypass por super-roles em
-- queries vindas do PostgREST) + uma policy por operação (SELECT/INSERT/
-- UPDATE/DELETE) com USING e WITH CHECK.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- natus_contas
-- ---------------------------------------------------------------------------
alter table public.natus_contas enable row level security;
alter table public.natus_contas force row level security;

drop policy if exists "contas: dono pode ler" on public.natus_contas;
create policy "contas: dono pode ler"
  on public.natus_contas
  for select
  using (auth.uid() = user_id);

drop policy if exists "contas: dono pode inserir" on public.natus_contas;
create policy "contas: dono pode inserir"
  on public.natus_contas
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "contas: dono pode atualizar" on public.natus_contas;
create policy "contas: dono pode atualizar"
  on public.natus_contas
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "contas: dono pode deletar" on public.natus_contas;
create policy "contas: dono pode deletar"
  on public.natus_contas
  for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- natus_transacoes
-- ---------------------------------------------------------------------------
alter table public.natus_transacoes enable row level security;
alter table public.natus_transacoes force row level security;

drop policy if exists "transacoes: dono pode ler" on public.natus_transacoes;
create policy "transacoes: dono pode ler"
  on public.natus_transacoes
  for select
  using (auth.uid() = user_id);

drop policy if exists "transacoes: dono pode inserir" on public.natus_transacoes;
create policy "transacoes: dono pode inserir"
  on public.natus_transacoes
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "transacoes: dono pode atualizar" on public.natus_transacoes;
create policy "transacoes: dono pode atualizar"
  on public.natus_transacoes
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "transacoes: dono pode deletar" on public.natus_transacoes;
create policy "transacoes: dono pode deletar"
  on public.natus_transacoes
  for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- natus_metas_financeiras
-- ---------------------------------------------------------------------------
alter table public.natus_metas_financeiras enable row level security;
alter table public.natus_metas_financeiras force row level security;

drop policy if exists "metas: dono pode ler" on public.natus_metas_financeiras;
create policy "metas: dono pode ler"
  on public.natus_metas_financeiras
  for select
  using (auth.uid() = user_id);

drop policy if exists "metas: dono pode inserir" on public.natus_metas_financeiras;
create policy "metas: dono pode inserir"
  on public.natus_metas_financeiras
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "metas: dono pode atualizar" on public.natus_metas_financeiras;
create policy "metas: dono pode atualizar"
  on public.natus_metas_financeiras
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "metas: dono pode deletar" on public.natus_metas_financeiras;
create policy "metas: dono pode deletar"
  on public.natus_metas_financeiras
  for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- natus_aportes_meta — dupla checagem: dono direto + dono da meta
-- ---------------------------------------------------------------------------
alter table public.natus_aportes_meta enable row level security;
alter table public.natus_aportes_meta force row level security;

drop policy if exists "aportes: dono pode ler" on public.natus_aportes_meta;
create policy "aportes: dono pode ler"
  on public.natus_aportes_meta
  for select
  using (auth.uid() = user_id);

drop policy if exists "aportes: dono pode inserir" on public.natus_aportes_meta;
create policy "aportes: dono pode inserir"
  on public.natus_aportes_meta
  for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.natus_metas_financeiras m
      where m.id = meta_id and m.user_id = auth.uid()
    )
  );

drop policy if exists "aportes: dono pode atualizar" on public.natus_aportes_meta;
create policy "aportes: dono pode atualizar"
  on public.natus_aportes_meta
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "aportes: dono pode deletar" on public.natus_aportes_meta;
create policy "aportes: dono pode deletar"
  on public.natus_aportes_meta
  for delete
  using (auth.uid() = user_id);
