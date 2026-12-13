-- ============================================================================
-- Blindagem da auditoria de segurança de 12/12/2026
-- ============================================================================
-- O que o banco "rad" mostrava antes desta migration (medido pelo conector):
--   1. `authenticated` tinha TRUNCATE, TRIGGER e REFERENCES nas 6 tabelas natus_*.
--      TRUNCATE ignora RLS: um único caminho de SQL como `authenticated` em
--      qualquer um dos ~30 apps do banco apagaria os dados de todos os usuários.
--   2. `authenticated` tinha INSERT/UPDATE/DELETE em natus_audit_log. A RLS
--      barrava, mas o histórico só deve ser escrito pelo gatilho.
--   3. A policy de INSERT de natus_aportes_meta só conferia `user_id`. A
--      migration 002 previa conferir também o dono da meta, e isso nunca chegou
--      ao banco (as policies de lá foram criadas pelo painel, com outro nome).
--   4. natus_check_auth_rate_limit, aberta sem login, aceitava qualquer chave e
--      o limite vinha do cliente. Bastava chamar com e-mails inventados para
--      encher o banco compartilhado, uma linha por chamada.
--   5. natus_registros e natus_aportes_meta não tinham limite de inserção
--      (as outras 3 tabelas têm); cada registro podia ter 64 KB.
--   6. natus_registros_touch e natus_validar_pessoa (funções de gatilho)
--      tinham EXECUTE para anon e authenticated.
--   7. natus_incrementar_valor_meta aceitava valor zero ou negativo.
--
-- Nada aqui muda dado de usuário. Assinaturas e retornos das funções que o app
-- chama ficam iguais.
-- ============================================================================

-- 1. Privilégios que ninguém de fora precisa (TRUNCATE ignora RLS) ----------
revoke truncate, trigger, references on
  public.natus_contas,
  public.natus_transacoes,
  public.natus_metas_financeiras,
  public.natus_aportes_meta,
  public.natus_registros,
  public.natus_audit_log,
  public.natus_rate_limits,
  public.natus_auth_rate_limit
from public, anon, authenticated;

-- 2. Histórico de alterações: o usuário só lê -------------------------------
-- Quem grava é natus_audit_trigger (SECURITY DEFINER); quem apaga são
-- natus_excluir_conta e natus_purgar_audit_log (também SECURITY DEFINER).
revoke insert, update, delete on public.natus_audit_log from public, anon, authenticated;

-- 3. Aporte só em meta própria ----------------------------------------------
-- Checagem de chave estrangeira ignora RLS: sem o exists, um usuário gravava
-- aporte apontando para a meta de outro (e descobria se o id existe).
alter policy natus_aportes_insert on public.natus_aportes_meta
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.natus_metas_financeiras m
      where m.id = meta_id and m.user_id = (select auth.uid())
    )
  );

-- 4. Limite de login: regra do servidor, sem virar depósito de linhas -------
-- p_max e p_janela_segs continuam na assinatura só para o app atual funcionar;
-- o servidor ignora os dois e usa 5 tentativas por minuto.
-- Isto é cortesia para o app honesto: quem chama o Auth direto pula esta
-- função. Quem barra força bruta é o limite do próprio Auth do Supabase.
-- Por isso, se alguém tentar encher a tabela (mais de 20 mil janelas; o uso
-- normal é de dezenas por dia), a função deixa de gravar chave nova e deixa
-- passar, em vez de travar o login de todo mundo.
create or replace function public.natus_check_auth_rate_limit(p_chave text, p_max integer, p_janela_segs integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  c_max        constant int := 5;
  c_janela     constant int := 60;
  c_teto_linhas constant int := 20000;
  v_janela     timestamptz;
  v_count      int;
begin
  if p_chave is null
     or length(p_chave) > 266
     or p_chave !~ '^auth:login:[^[:space:]@]+@[^[:space:]@]+$' then
    raise exception 'Chave inválida' using errcode = '22023';
  end if;

  v_janela := date_trunc('second', now()) - (
    extract(epoch from now())::int % c_janela * interval '1 second'
  );

  update public.natus_auth_rate_limit
     set contagem = contagem + 1
   where chave = p_chave and janela_inicio = v_janela
  returning contagem into v_count;

  if not found then
    if exists (select 1 from public.natus_auth_rate_limit offset c_teto_linhas) then
      return;
    end if;

    insert into public.natus_auth_rate_limit (chave, janela_inicio, contagem)
    values (p_chave, v_janela, 1)
    on conflict (chave, janela_inicio)
    do update set contagem = natus_auth_rate_limit.contagem + 1
    returning contagem into v_count;
  end if;

  if v_count > c_max then
    raise exception 'Rate limit atingido. Tente novamente em % segundos', c_janela
      using errcode = 'P0001';
  end if;

  if random() < 0.02 then
    delete from public.natus_auth_rate_limit
    where janela_inicio < now() - interval '24 hours';
  end if;
end;
$$;

-- 5. Limite de inserção em natus_registros e natus_aportes_meta --------------
-- Mesmo padrão das outras 3 tabelas (natus_check_rate_limit, por auth.uid()).
-- natus_registros também ganha teto de 5 mil itens por usuário e de 16 KB por
-- item (o maior hoje tem 49 bytes), para uma conta só não encher o banco.
create or replace function public.natus_registros_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.natus_check_rate_limit('insert_registro', 300, 60) then
    raise exception 'Limite de 300 registros por minuto atingido. Aguarde um minuto e tente de novo.'
      using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.natus_registros
    where user_id = auth.uid()
    offset 4999
  ) then
    raise exception 'Limite de 5 mil itens atingido.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create or replace function public.natus_aportes_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.natus_check_rate_limit('insert_aporte', 60, 60) then
    raise exception 'Limite de 60 aportes por minuto atingido. Aguarde um minuto e tente de novo.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_natus_registros_rate_limit on public.natus_registros;
create trigger trg_natus_registros_rate_limit
  before insert on public.natus_registros
  for each row execute function public.natus_registros_rate_limit();

drop trigger if exists trg_natus_aportes_rate_limit on public.natus_aportes_meta;
create trigger trg_natus_aportes_rate_limit
  before insert on public.natus_aportes_meta
  for each row execute function public.natus_aportes_rate_limit();

alter table public.natus_registros drop constraint natus_registros_dados_check;
alter table public.natus_registros add constraint natus_registros_dados_check
  check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) <= 16384);

-- 6. Funções de gatilho não são chamadas por ninguém de fora -----------------
-- (EXECUTE só é conferido ao criar o gatilho, não a cada disparo.)
revoke execute on function public.natus_registros_touch()      from public, anon, authenticated;
revoke execute on function public.natus_validar_pessoa()       from public, anon, authenticated;
revoke execute on function public.natus_registros_rate_limit() from public, anon, authenticated;
revoke execute on function public.natus_aportes_rate_limit()   from public, anon, authenticated;

-- 7. Aporte em meta: só valor positivo ---------------------------------------
create or replace function public.natus_incrementar_valor_meta(p_meta_id uuid, p_valor numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_valor is null or p_valor <= 0 then
    raise exception 'Valor do aporte deve ser maior que zero' using errcode = '22023';
  end if;

  update public.natus_metas_financeiras
  set valor_atual = valor_atual + p_valor,
      status = case
        when valor_atual + p_valor >= valor_alvo then 'concluida'
        else status
      end,
      updated_at = now()
  where id = p_meta_id
    and user_id = auth.uid();
end;
$$;
