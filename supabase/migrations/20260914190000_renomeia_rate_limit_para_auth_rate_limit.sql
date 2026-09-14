-- ============================================================================
-- Natus — Desfaz a quase-colisão de nomes entre as duas tabelas de rate limit
-- ============================================================================
-- natus_rate_limit (singular, pré-login) e natus_rate_limits (plural,
-- pós-login) diferem só pelo "s" final — risco de confusão/DDL acidental.
-- Renomeia SÓ a singular (versionada aqui, migration 004) para
-- natus_auth_rate_limit, pareando com o nome da função que já a usa
-- (natus_check_auth_rate_limit). A tabela plural NÃO é tocada — pertence
-- aos 3 triggers do banco (trg_natus_{contas,metas,transacoes}_rate_limit),
-- não versionados aqui. Ver supabase/README.md.
--
-- RENAME preserva PK/unique/índice/dado; CREATE OR REPLACE com a mesma
-- assinatura preserva os grants da função (revoke/grant não precisam rodar de novo).
-- ============================================================================

ALTER TABLE public.natus_rate_limit RENAME TO natus_auth_rate_limit;

CREATE OR REPLACE FUNCTION public.natus_check_auth_rate_limit(
  p_chave       text,
  p_max         int,
  p_janela_segs int
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  insert into public.natus_auth_rate_limit (chave, janela_inicio, contagem)
  values (p_chave, v_janela, 1)
  on conflict (chave, janela_inicio)
  do update set contagem = natus_auth_rate_limit.contagem + 1
  returning contagem into v_count;

  if v_count > p_max then
    raise exception 'Rate limit atingido. Tente novamente em % segundos', p_janela_segs
      using errcode = 'P0001';
  end if;

  if random() < 0.02 then
    delete from public.natus_auth_rate_limit
    where janela_inicio < now() - interval '24 hours';
  end if;
end;
$$;
