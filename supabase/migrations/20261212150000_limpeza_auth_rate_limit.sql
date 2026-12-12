-- ============================================================================
-- Limpeza diária de natus_auth_rate_limit (e-mails digitados no login)
-- ============================================================================
-- A tabela guarda o e-mail digitado no login (chave), o início da janela e a
-- contagem. A maior janela usada é de 5 minutos (src/lib/rate-limiter.ts).
-- A natus_check_auth_rate_limit já apagava o que passa de 24 h, mas só em 2%
-- das chamadas (sorteio): com poucos logins, quase nunca rodava. Em
-- 12/12/2026 havia linha de 18/08/2026. A exclusão de conta não alcança esta
-- tabela, porque ela não guarda user_id.
--
-- Esta migration agenda a limpeza diária com o mesmo corte de 24 h.
-- DELETE simples por data, com índice em janela_inicio
-- (idx_natus_rate_limit_janela): sem erro de conflito, sem repetição.
-- ============================================================================

create or replace function public.natus_purgar_auth_rate_limit()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.natus_auth_rate_limit
  where janela_inicio < now() - interval '24 hours';
$$;

revoke all on function public.natus_purgar_auth_rate_limit() from public, anon, authenticated;
grant execute on function public.natus_purgar_auth_rate_limit() to service_role;

select cron.unschedule(jobid)
  from cron.job
 where jobname = 'natus-purgar-auth-rate-limit';

select cron.schedule(
  'natus-purgar-auth-rate-limit',
  '23 3 * * *',
  $$select public.natus_purgar_auth_rate_limit()$$
);
