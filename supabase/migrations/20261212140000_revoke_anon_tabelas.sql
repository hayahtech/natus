-- ============================================================================
-- Tira todo acesso do papel `anon` (sem login) às tabelas natus_*
-- ============================================================================
-- O Supabase dá ALL (inclusive TRUNCATE) a `anon` em tabela nova do `public`.
-- Nada vazava: as políticas destas tabelas valem só para `authenticated`, e a
-- API não oferece TRUNCATE. Mas o natus só funciona com login, e a
-- natus_registros já nasceu sem acesso de `anon` (migration 20261031120000).
-- Aqui as outras ficam iguais a ela.
--
-- Sem login, o app só chama a função natus_check_auth_rate_limit
-- (SECURITY DEFINER), que não depende destes grants.
-- natus_auth_rate_limit e natus_rate_limits já não tinham grant nenhum.
-- ============================================================================

revoke all on public.natus_aportes_meta      from anon;
revoke all on public.natus_audit_log         from anon;
revoke all on public.natus_contas            from anon;
revoke all on public.natus_metas_financeiras from anon;
revoke all on public.natus_transacoes        from anon;
