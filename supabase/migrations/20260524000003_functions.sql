-- ============================================================================
-- Natus — Funções RPC
-- ============================================================================
-- Funções marcadas como SECURITY DEFINER precisam validar auth.uid() para
-- não viraram via de escalada. natus_incrementar_valor_meta exige que o
-- chamador seja dono da meta.
-- ============================================================================

create or replace function public.natus_incrementar_valor_meta(
  p_meta_id uuid,
  p_valor   numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  -- Garante que o chamador é dono da meta
  select user_id into v_user_id
  from public.natus_metas_financeiras
  where id = p_meta_id;

  if v_user_id is null then
    raise exception 'Meta não encontrada';
  end if;

  if v_user_id <> auth.uid() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  update public.natus_metas_financeiras
  set valor_atual = valor_atual + p_valor,
      updated_at = now()
  where id = p_meta_id;
end;
$$;

-- Restringe execução a usuários autenticados
revoke all on function public.natus_incrementar_valor_meta(uuid, numeric) from public;
grant execute on function public.natus_incrementar_valor_meta(uuid, numeric) to authenticated;
