-- ============================================================================
-- Retenção do histórico de alterações (natus_audit_log): 12 meses
-- ============================================================================
-- A Política de Privacidade promete guardar o histórico de alterações por
-- 12 meses, mas a função apagava só o que passava de 5 anos e nenhum
-- agendamento a chamava: na prática, nada era apagado nunca.
--
-- Esta migration:
--   1. muda o corte da função para 12 meses;
--   2. cria índice por data, para a limpeza não varrer a tabela inteira;
--   3. agenda a limpeza diária no pg_cron (03:17 UTC, fora do horário de uso).
--
-- A limpeza é um DELETE simples por data: não levanta erro de conflito
-- (40001/40P01) e não repete sozinha (regra do banco compartilhado "rad").
-- ============================================================================

create or replace function public.natus_purgar_audit_log()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.natus_audit_log
  where criado_em < now() - interval '12 months';
$$;

-- `create or replace` preserva os grants; reafirmar não custa.
revoke all on function public.natus_purgar_audit_log() from public, anon, authenticated;
grant execute on function public.natus_purgar_audit_log() to service_role;

create index if not exists idx_natus_audit_log_criado_em
  on public.natus_audit_log (criado_em);

-- Agendamento idempotente: remove o anterior, se existir, e cria de novo.
select cron.unschedule(jobid)
  from cron.job
 where jobname = 'natus-purgar-audit-log';

select cron.schedule(
  'natus-purgar-audit-log',
  '17 3 * * *',
  $$select public.natus_purgar_audit_log()$$
);
