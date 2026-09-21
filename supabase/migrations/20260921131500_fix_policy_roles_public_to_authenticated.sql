-- ============================================================================
-- NATUS — corrige role das policies (roles:{public} -> {authenticated})
-- Aplicar no projeto `rad` (nrrnogydbrbujyygiddu)
-- ============================================================================
--
-- Achado da auditoria LGPD do portfólio (21/09/2026): as 17 policies das 6
-- tabelas `natus_*` (contas, transações, metas, aportes, audit_log,
-- rate_limits) estão todas com `roles: {public}` em vez de `{authenticated}`.
-- Mesmo padrão sistêmico encontrado em jejum/checkpoint-flow/kevar/
-- rahmemcrm — parece vir do mesmo jeito de criar policy sem `to authenticated`
-- explícito.
--
-- Sem efeito prático hoje: todo `qual`/`with_check` depende de
-- `auth.uid() = user_id`, e `anon` nunca tem `auth.uid()` — mas o Natus é
-- o app financeiro com usuário real em produção do portfólio, e não faz
-- sentido a policy mais ampla ficar em nenhuma tabela aqui.
--
-- `ALTER POLICY ... TO authenticated` só troca a role — não mexe em
-- `qual`/`with_check`, então não há risco de alterar o comportamento das
-- policies, só de fechar a role que sobrava. NÃO toca nas funções
-- `natus_check_rate_limit`/`natus_check_auth_rate_limit` nem em nada do
-- README (supabase/README.md) — fora do escopo deste achado.
-- ============================================================================

alter policy "natus_aportes_delete" on public.natus_aportes_meta to authenticated;
alter policy "natus_aportes_insert" on public.natus_aportes_meta to authenticated;
alter policy "natus_aportes_select" on public.natus_aportes_meta to authenticated;

alter policy "audit: apenas trigger pode inserir" on public.natus_audit_log to authenticated;
alter policy "audit: dono pode ler" on public.natus_audit_log to authenticated;

alter policy "natus_contas_delete" on public.natus_contas to authenticated;
alter policy "natus_contas_insert" on public.natus_contas to authenticated;
alter policy "natus_contas_select" on public.natus_contas to authenticated;
alter policy "natus_contas_update" on public.natus_contas to authenticated;

alter policy "natus_metas_delete" on public.natus_metas_financeiras to authenticated;
alter policy "natus_metas_insert" on public.natus_metas_financeiras to authenticated;
alter policy "natus_metas_select" on public.natus_metas_financeiras to authenticated;
alter policy "natus_metas_update" on public.natus_metas_financeiras to authenticated;

alter policy "natus_rate_limits_self" on public.natus_rate_limits to authenticated;

alter policy "natus_transacoes_delete" on public.natus_transacoes to authenticated;
alter policy "natus_transacoes_insert" on public.natus_transacoes to authenticated;
alter policy "natus_transacoes_select" on public.natus_transacoes to authenticated;
alter policy "natus_transacoes_update" on public.natus_transacoes to authenticated;


-- ── Conferência do efeito (rodar depois de aplicar) ──────────────────────────
-- select tablename, policyname, roles from pg_policies where tablename like 'natus\_%' order by tablename;
-- -- esperado: {authenticated} nas 17 linhas
