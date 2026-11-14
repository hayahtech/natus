-- BASELINE — registra no repositório o que já existia em produção, criado pelo painel.
--
-- Nada aqui foi executado em produção em 14/11/2026: o banco já tinha tudo isto. O arquivo
-- existe para que um ambiente novo nasça igual. Copiado do banco com pg_get_functiondef /
-- pg_get_triggerdef nessa data. Em ambiente novo, roda entre a 005 e a de search_path.
--
-- ⚠️ Sem estes três triggers o app não grava: são eles que preenchem user_id em
-- natus_contas, natus_metas_financeiras e natus_transacoes.

create table if not exists public.natus_rate_limits (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null,
  action        text not null,
  window_start  timestamptz not null default now(),
  request_count integer not null default 1,
  unique (user_id, action, window_start)
);

alter table public.natus_rate_limits enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'natus_rate_limits' and policyname = 'natus_rate_limits_self'
  ) then
    create policy natus_rate_limits_self on public.natus_rate_limits
      for all to authenticated using (auth.uid() = user_id);
  end if;
end $$;

-- Rate limit pós-login por auth.uid(). Devolve boolean (true = dentro do limite).
-- Não confundir com natus_check_auth_rate_limit (pré-login, por e-mail, devolve void).
create or replace function public.natus_check_rate_limit(
  p_action text, p_max_requests integer default 30, p_window_seconds integer default 60
) returns boolean
language plpgsql security definer set search_path to 'public'
as $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_window_start timestamptz;
  v_count int;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- Janela arredondada para o início do intervalo
  v_window_start := date_trunc('minute', now())
    + (floor(extract(epoch from (now() - date_trunc('minute', now()))) / p_window_seconds) * p_window_seconds) * interval '1 second';

  -- Tenta inserir ou incrementar
  INSERT INTO public.natus_rate_limits (user_id, action, window_start, request_count)
  VALUES (v_user_id, p_action, v_window_start, 1)
  ON CONFLICT (user_id, action, window_start)
  DO UPDATE SET request_count = natus_rate_limits.request_count + 1
  RETURNING request_count INTO v_count;

  -- Limpa janelas antigas (mais de 1 hora)
  DELETE FROM public.natus_rate_limits
  WHERE user_id = v_user_id AND window_start < now() - interval '1 hour';

  RETURN v_count <= p_max_requests;
END;
$function$;

create or replace function public.natus_contas_rate_limit() returns trigger
language plpgsql security definer set search_path to 'public'
as $function$
BEGIN
  IF NOT public.natus_check_rate_limit('insert_conta', 5, 60) THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 5 accounts per minute'
      USING ERRCODE = 'P0001';
  END IF;

  NEW.user_id := auth.uid();
  NEW.created_at := now();
  NEW.updated_at := now();
  RETURN NEW;
END;
$function$;

create or replace function public.natus_metas_rate_limit() returns trigger
language plpgsql security definer set search_path to 'public'
as $function$
BEGIN
  IF NOT public.natus_check_rate_limit('insert_meta', 10, 60) THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 10 goals per minute'
      USING ERRCODE = 'P0001';
  END IF;

  NEW.user_id := auth.uid();
  NEW.created_at := now();
  NEW.updated_at := now();
  RETURN NEW;
END;
$function$;

-- Limite de 30/min como estava no banco; a migration 20261114010000 sobe para 1000/min.
create or replace function public.natus_transacoes_rate_limit() returns trigger
language plpgsql security definer set search_path to 'public'
as $function$
BEGIN
  IF NOT public.natus_check_rate_limit('insert_transacao', 30, 60) THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 30 transactions per minute'
      USING ERRCODE = 'P0001';
  END IF;

  NEW.user_id := auth.uid();
  NEW.created_at := now();
  NEW.updated_at := now();
  RETURN NEW;
END;
$function$;

revoke execute on function public.natus_check_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.natus_contas_rate_limit() from public, anon, authenticated;
revoke execute on function public.natus_metas_rate_limit() from public, anon, authenticated;
revoke execute on function public.natus_transacoes_rate_limit() from public, anon, authenticated;

drop trigger if exists trg_natus_contas_rate_limit on public.natus_contas;
create trigger trg_natus_contas_rate_limit before insert on public.natus_contas
  for each row execute function public.natus_contas_rate_limit();

drop trigger if exists trg_natus_metas_rate_limit on public.natus_metas_financeiras;
create trigger trg_natus_metas_rate_limit before insert on public.natus_metas_financeiras
  for each row execute function public.natus_metas_rate_limit();

drop trigger if exists trg_natus_transacoes_rate_limit on public.natus_transacoes;
create trigger trg_natus_transacoes_rate_limit before insert on public.natus_transacoes
  for each row execute function public.natus_transacoes_rate_limit();
