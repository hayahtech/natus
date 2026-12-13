-- ============================================================================
-- Teto total por usuário (follow-up da blindagem de 12/12/2026)
-- ============================================================================
-- Problema medido antes desta migration:
--   O banco "rad" é compartilhado por ~30 apps e o plano Free tem 500 MB (em
--   12/12 ele estava em 315 MB). Os gatilhos do Natus só limitavam a TAXA de
--   inserção (por minuto), nunca o TOTAL:
--     * 1000 lançamentos por minuto = ~1,4 milhão de linhas por dia, sem fim;
--     * UPDATE e DELETE não tinham limite nenhum, e cada linha alterada grava
--       uma cópia (antes + depois) em natus_audit_log, que também não tinha
--       teto. Um laço de UPDATE enchia o banco só pelo histórico.
--   O cadastro do radt está aberto no mesmo login, então qualquer conta
--   confirmada por e-mail chega às tabelas do Natus pela API.
--   Se o banco encher, TODOS os apps param de gravar.
--
-- O que muda (somente funções e gatilhos; nenhuma linha de usuário é tocada):
--   1. Tetos por usuário: 200 contas, 500 metas, 5 mil aportes e 30 mil
--      lançamentos. Gatilho AFTER INSERT por COMANDO (não por linha): confere
--      uma vez se o usuário passou do teto e, se passou, desfaz o comando
--      inteiro com P0001 e mensagem em português (o app mostra).
--   2. Histórico (natus_audit_log): para de gravar quando a tabela passa de
--      64 MiB OU o usuário já tem 30 mil linhas dele. O gatilho NÃO levanta
--      erro: perder um evento de auditoria é aceitável, derrubar o app do
--      usuário (ou o banco dos outros 29 apps) não é. A retenção de 12 meses
--      (natus_purgar_audit_log) devolve o espaço com o tempo.
--
-- Por que por comando e com cache (medido no "rad", 1000 lançamentos de uma vez,
-- gatilhos de antes = 275 ms com o usuário vazio e 448 ms com 5 mil linhas):
--   * SQL montado com format()/execute a cada linha: 4680 ms e 5716 ms (17x).
--   * consulta fixa a cada linha: 605 ms e 1984 ms; ainda cresce com o tamanho,
--     porque contar até o teto lê todas as linhas do usuário, uma vez por linha.
--   * por comando (esta versão): uma leitura por lote. No histórico, a contagem
--     do usuário fica em cache dentro da transação (variável local, some no
--     COMMIT); o tamanho da tabela é conferido a cada linha, que é barato.
--
-- Assinaturas e retornos das funções que o app chama ficam iguais.
-- natus_check_rate_limit (boolean, por auth.uid()) e os gatilhos de taxa NÃO
-- são tocados. natus_registros já tinha teto (5 mil por usuário, migration
-- 20261212160000).
-- ============================================================================

-- 1. Ajudantes (só os gatilhos chamam; ninguém de fora) ----------------------
-- Consultas FIXAS, uma por tabela: tem plano guardado pelo Postgres.
-- "Excedido" = existe linha na posição p_max+1, ou seja, mais de p_max linhas.
create or replace function public.natus_teto_excedido(p_tabela regclass, p_usuario uuid, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_excedido boolean;
begin
  if p_usuario is null or p_max is null or p_max < 0 then
    return false;
  end if;
  if p_tabela = 'public.natus_transacoes'::regclass then
    select exists (select 1 from public.natus_transacoes where user_id = p_usuario offset p_max) into v_excedido;
  elsif p_tabela = 'public.natus_contas'::regclass then
    select exists (select 1 from public.natus_contas where user_id = p_usuario offset p_max) into v_excedido;
  elsif p_tabela = 'public.natus_metas_financeiras'::regclass then
    select exists (select 1 from public.natus_metas_financeiras where user_id = p_usuario offset p_max) into v_excedido;
  elsif p_tabela = 'public.natus_aportes_meta'::regclass then
    select exists (select 1 from public.natus_aportes_meta where user_id = p_usuario offset p_max) into v_excedido;
  elsif p_tabela = 'public.natus_audit_log'::regclass then
    select exists (select 1 from public.natus_audit_log where user_id = p_usuario offset p_max) into v_excedido;
  else
    raise exception 'natus_teto_excedido: tabela % sem teto definido', p_tabela
      using errcode = '22023';
  end if;
  return coalesce(v_excedido, false);
end;
$$;

-- Histórico cheio? Tamanho da tabela a cada chamada (barato); contagem do
-- usuário uma vez por transação, guardada em variável local da transação
-- (set_config com is_local = true; some sozinha no COMMIT/ROLLBACK, não vaza
-- entre requisições nem entre usuários, que têm chaves diferentes).
create or replace function public.natus_historico_cheio(p_usuario uuid, p_max_linhas integer, p_max_bytes bigint)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chave text;
  v_flag  text;
begin
  if pg_total_relation_size('public.natus_audit_log') > p_max_bytes then
    return true;
  end if;
  v_chave := 'natus.hist_cheio_' || replace(p_usuario::text, '-', '');
  v_flag := current_setting(v_chave, true);
  if coalesce(v_flag, '') = '' then
    -- "cheio" = já tem p_max_linhas (a próxima passaria do teto), por isso -1.
    v_flag := case when public.natus_teto_excedido('public.natus_audit_log', p_usuario, p_max_linhas - 1)
                   then '1' else '0' end;
    perform set_config(v_chave, v_flag, true);
  end if;
  return v_flag = '1';
end;
$$;

-- Gatilho genérico de teto: argumentos = máximo e nome para a mensagem.
create or replace function public.natus_teto_total()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.natus_teto_excedido(tg_relid::regclass, auth.uid(), tg_argv[0]::integer) then
    raise exception 'Limite de % % atingido. Apague ou exporte os mais antigos.', tg_argv[0], tg_argv[1]
      using errcode = 'P0001';
  end if;
  return null;
end;
$$;

-- EXECUTE nasce aberto no Postgres: fechar (a primeira recebe nome de tabela).
revoke execute on function public.natus_teto_excedido(regclass, uuid, integer)  from public, anon, authenticated;
revoke execute on function public.natus_historico_cheio(uuid, integer, bigint)  from public, anon, authenticated;
revoke execute on function public.natus_teto_total()                             from public, anon, authenticated;

-- 2. Tetos: um gatilho por tabela, depois do comando ---------------------------
drop trigger if exists trg_natus_teto_contas on public.natus_contas;
create trigger trg_natus_teto_contas
  after insert on public.natus_contas
  for each statement execute function public.natus_teto_total('200', 'contas');

drop trigger if exists trg_natus_teto_metas on public.natus_metas_financeiras;
create trigger trg_natus_teto_metas
  after insert on public.natus_metas_financeiras
  for each statement execute function public.natus_teto_total('500', 'metas');

drop trigger if exists trg_natus_teto_aportes on public.natus_aportes_meta;
create trigger trg_natus_teto_aportes
  after insert on public.natus_aportes_meta
  for each statement execute function public.natus_teto_total('5000', 'aportes');

drop trigger if exists trg_natus_teto_transacoes on public.natus_transacoes;
create trigger trg_natus_teto_transacoes
  after insert on public.natus_transacoes
  for each statement execute function public.natus_teto_total('30000', 'lançamentos');

-- 3. Histórico: para de gravar no teto, nunca derruba a operação -------------
create or replace function public.natus_audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id    uuid;
  v_registro   uuid;
  v_antes      jsonb;
  v_depois     jsonb;
  v_cheio      boolean := false;
begin
  -- Extrai user_id da linha (presente em todas as tabelas auditadas)
  if TG_OP = 'DELETE' then
    v_user_id  := OLD.user_id;
    v_registro := OLD.id;
    v_antes    := to_jsonb(OLD);
    v_depois   := null;
  elsif TG_OP = 'INSERT' then
    v_user_id  := NEW.user_id;
    v_registro := NEW.id;
    v_antes    := null;
    v_depois   := to_jsonb(NEW);
  else -- UPDATE
    v_user_id  := NEW.user_id;
    v_registro := NEW.id;
    v_antes    := to_jsonb(OLD);
    v_depois   := to_jsonb(NEW);
  end if;

  -- 30 mil linhas por usuário e 64 MiB na tabela inteira. Se a checagem em si
  -- falhar, grava como antes: ela nunca pode ser o motivo de a operação cair.
  begin
    v_cheio := public.natus_historico_cheio(v_user_id, 30000, 67108864);
  exception when others then
    v_cheio := false;
  end;

  if not v_cheio then
    insert into public.natus_audit_log
      (user_id, tabela, operacao, registro_id, dados_antes, dados_depois)
    values
      (v_user_id, TG_TABLE_SCHEMA || '.' || TG_TABLE_NAME, TG_OP, v_registro, v_antes, v_depois);
  end if;

  if TG_OP = 'DELETE' then
    return OLD;
  end if;
  return NEW;
end;
$$;
