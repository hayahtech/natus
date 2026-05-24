-- ============================================================================
-- Natus — Rate Limiting Server-side
-- ============================================================================
-- Tabela com janelas de contagem. Uma linha por (chave, janela_inicio).
-- A função RPC é SECURITY DEFINER mas valida a chave para evitar abuso.
-- ============================================================================

create table if not exists public.natus_rate_limit (
  id            bigserial primary key,
  chave         text        not null,
  janela_inicio timestamptz not null,
  contagem      int         not null default 1,
  constraint natus_rate_limit_unique unique (chave, janela_inicio)
);

create index if not exists idx_natus_rate_limit_janela
  on public.natus_rate_limit (janela_inicio);

-- Sem RLS: tabela não contém dados sensíveis; acesso controlado pela função
revoke all on public.natus_rate_limit from public, authenticated, anon;

-- ============================================================================
-- Função: natus_check_rate_limit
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
  if p_chave is null or length(p_chave) > 200 then
    raise exception 'Chave inválida' using errcode = '22023';
  end if;
  if p_max <= 0 or p_janela_segs <= 0 then
    raise exception 'Parâmetros inválidos' using errcode = '22023';
  end if;

  v_janela := date_trunc('second', now()) - (
    extract(epoch from now())::int % p_janela_segs * interval '1 second'
  );

  insert into public.natus_rate_limit (chave, janela_inicio, contagem)
  values (p_chave, v_janela, 1)
  on conflict (chave, janela_inicio)
  do update set contagem = natus_rate_limit.contagem + 1
  returning contagem into v_count;

  if v_count > p_max then
    raise exception 'Rate limit atingido. Tente novamente em % segundos', p_janela_segs
      using errcode = 'P0001';
  end if;

  if random() < 0.02 then
    delete from public.natus_rate_limit
    where janela_inicio < now() - interval '24 hours';
  end if;
end;
$$;

revoke all on function public.natus_check_rate_limit(text, int, int) from public;
grant execute on function public.natus_check_rate_limit(text, int, int) to anon, authenticated;
