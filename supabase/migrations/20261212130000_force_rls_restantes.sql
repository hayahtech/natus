-- ============================================================================
-- FORCE RLS nas 6 tabelas natus_* que ainda não tinham
-- ============================================================================
-- natus_audit_log e natus_registros já tinham FORCE; estas 6 ficaram de fora
-- (pendência do SCORECARD de 14/11/2026).
--
-- O que FORCE faz: obriga também o DONO da tabela a passar pelas políticas.
-- Efeito hoje: nenhum. O dono é `postgres`, que tem BYPASSRLS, e BYPASSRLS
-- vale mesmo com FORCE. As funções SECURITY DEFINER (exclusão de conta,
-- gatilhos de limite e de histórico) continuam funcionando igual.
-- É proteção para o futuro: se o dono passar a ser um papel sem BYPASSRLS,
-- as políticas continuam valendo para ele.
-- ============================================================================

alter table public.natus_aportes_meta      force row level security;
alter table public.natus_auth_rate_limit   force row level security;
alter table public.natus_contas            force row level security;
alter table public.natus_metas_financeiras force row level security;
alter table public.natus_rate_limits       force row level security;
alter table public.natus_transacoes        force row level security;
