-- Lote do scorecard de 14/11/2026. Aplicada em produção pelo conector nessa data.

-- 1) natus_registros passa a guardar também o que só existia no aparelho ou na memória:
--    regras de recorrência, regras de auto-categorização, cenários de aposentadoria e orçamento.
alter table public.natus_registros drop constraint if exists natus_registros_tipo_check;
alter table public.natus_registros add constraint natus_registros_tipo_check check (tipo in (
  'investimento', 'consorcio',
  'familia_membro', 'familia_mesada', 'familia_gasto_mesada',
  'familia_evento', 'familia_regra_divisao',
  'divida', 'compra_planejada', 'garantia', 'seguro', 'documento',
  'recorrente', 'regra_categoria', 'cenario_aposentadoria', 'orcamento'));

-- 2) Importar um extrato grava centenas de linhas de uma vez; 30/min travava no meio.
--    Só o número muda (30 -> 1000). natus_check_rate_limit NÃO é tocada.
create or replace function public.natus_transacoes_rate_limit() returns trigger
language plpgsql security definer set search_path to 'public'
as $function$
BEGIN
  IF NOT public.natus_check_rate_limit('insert_transacao', 1000, 60) THEN
    RAISE EXCEPTION 'Limite de 1000 lançamentos por minuto atingido. Aguarde um minuto e tente de novo.'
      USING ERRCODE = 'P0001';
  END IF;

  NEW.user_id := auth.uid();
  NEW.created_at := now();
  NEW.updated_at := now();
  RETURN NEW;
END;
$function$;
revoke execute on function public.natus_transacoes_rate_limit() from public, anon, authenticated;

-- 3) natus_rate_limits tinha todos os privilégios abertos para anon e authenticated.
--    Só as funções SECURITY DEFINER escrevem nela; com acesso direto o próprio usuário
--    podia apagar a contagem e furar o limite.
revoke all on public.natus_rate_limits from anon, authenticated;

-- 4) Exclusão de todos os dados do usuário (LGPD art. 18, VI), numa transação só.
--    Não apaga auth.users: o login é compartilhado com os outros apps do mesmo banco,
--    e apagar o usuário levaria junto os dados dele nesses apps.
create or replace function public.natus_excluir_conta() returns void
language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Usuário não autenticado' using errcode = '28000';
  end if;

  delete from public.natus_aportes_meta      where user_id = v_user;
  delete from public.natus_transacoes        where user_id = v_user;
  delete from public.natus_contas            where user_id = v_user;
  delete from public.natus_metas_financeiras where user_id = v_user;
  delete from public.natus_registros         where user_id = v_user;
  delete from public.natus_rate_limits       where user_id = v_user;
  -- Por último: os deletes acima ainda geram linhas de auditoria.
  delete from public.natus_audit_log         where user_id = v_user;
end;
$function$;

revoke execute on function public.natus_excluir_conta() from public, anon;
grant execute on function public.natus_excluir_conta() to authenticated;
