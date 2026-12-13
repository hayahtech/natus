-- ============================================================================
-- Conferência da migration 20261212180000_teto_total_por_usuario.sql
-- ============================================================================
-- Rodar no "rad" pelo conector (execute_sql), DEPOIS da migration aplicada
-- (antes dela, o teste acusa cada teto que não existe).
-- Termina SEMPRE com erro de propósito: o erro desfaz tudo o que o teste gravou
-- (cerca de 36 mil linhas de carga e 30 mil do histórico). A resposta está na
-- mensagem:
--   "teto: 21 de 21 ok (tudo desfeito)"  → tudo certo
--   "teto: FALHOU (tudo desfeito) | ..." → o item que fugiu do esperado
-- A carga entra com os gatilhos de usuário desligados (ALTER TABLE ... DISABLE
-- TRIGGER USER, o papel do conector não pode mudar session_replication_role) só
-- dentro da transação; o erro final religa tudo. Todos os gatilhos estavam
-- ligados ('O') quando isto foi escrito. O ALTER segura as 4 tabelas contra
-- escrita por alguns segundos: rode fora do horário de uso. Depois os gatilhos
-- reais respondem às inserções feitas como `authenticated`, no limite exato:
-- teto-1 linhas aceita, teto recusa.
-- Evite rodar várias vezes seguidas: o espaço das linhas desfeitas só volta
-- quando o autovacuum passa.
-- ============================================================================
do $teste$
declare
  v_eu uuid := (select user_id from public.natus_registros limit 1);
  v_meta uuid;
  v_n int;
  v_antes bigint;
  v_depois bigint;
  esperado text[] := '{}';
  obtido text[] := '{}';
  falhas text[] := '{}';
begin
  if v_eu is null then
    raise exception 'teto: sem usuário em natus_registros para testar';
  end if;

  -- Ajudantes fechados --------------------------------------------------------
  esperado := esperado || 'ajudantes_executaveis_por_fora=false'::text;
  obtido := obtido || ('ajudantes_executaveis_por_fora=' || (
    has_function_privilege('anon', 'public.natus_teto_excedido(regclass,uuid,integer)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.natus_teto_excedido(regclass,uuid,integer)', 'EXECUTE')
    or has_function_privilege('anon', 'public.natus_historico_cheio(uuid,integer,bigint)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.natus_historico_cheio(uuid,integer,bigint)', 'EXECUTE')
    or has_function_privilege('anon', 'public.natus_teto_total()', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.natus_teto_total()', 'EXECUTE'))::text);

  -- Lógica dos ajudantes ------------------------------------------------------
  esperado := esperado || 'teto_usuario_sem_linhas=false'::text;
  obtido := obtido || ('teto_usuario_sem_linhas=' || public.natus_teto_excedido('public.natus_contas', gen_random_uuid(), 0)::text);
  esperado := esperado || 'teto_usuario_nulo=false'::text;
  obtido := obtido || ('teto_usuario_nulo=' || public.natus_teto_excedido('public.natus_contas', null, 5)::text);
  esperado := esperado || 'tabela_sem_teto=22023'::text;
  begin
    perform public.natus_teto_excedido('public.natus_registros', v_eu, 5);
    obtido := obtido || 'tabela_sem_teto=aceitou'::text;
  exception when others then obtido := obtido || ('tabela_sem_teto=' || sqlstate);
  end;
  esperado := esperado || 'historico_por_bytes=true'::text;
  obtido := obtido || ('historico_por_bytes=' || public.natus_historico_cheio(v_eu, 100000000, 1)::text);
  esperado := esperado || 'historico_folgado=false'::text;
  obtido := obtido || ('historico_folgado=' || public.natus_historico_cheio(gen_random_uuid(), 30000, 1099511627776)::text);

  -- Carga: cada tabela até teto-1, sem disparar gatilho ----------------------
  alter table public.natus_contas disable trigger user;
  alter table public.natus_metas_financeiras disable trigger user;
  alter table public.natus_aportes_meta disable trigger user;
  alter table public.natus_transacoes disable trigger user;

  insert into public.natus_contas (user_id, banco, nome, tipo)
    select v_eu, 'banco', 'c' || i, 'corrente'
    from generate_series(1, 199 - (select count(*) from public.natus_contas where user_id = v_eu)::int) i;

  insert into public.natus_metas_financeiras (user_id, nome, categoria, valor_alvo, data_alvo)
    select v_eu, 'm' || i, 'outros', 100, current_date + 30
    from generate_series(1, 499 - (select count(*) from public.natus_metas_financeiras where user_id = v_eu)::int) i;
  select id into v_meta from public.natus_metas_financeiras where user_id = v_eu limit 1;

  insert into public.natus_aportes_meta (user_id, meta_id, data, valor)
    select v_eu, v_meta, current_date, 1
    from generate_series(1, 4999 - (select count(*) from public.natus_aportes_meta where user_id = v_eu)::int) i;

  insert into public.natus_transacoes (user_id, data, descricao, categoria, conta, tipo, valor)
    select v_eu, current_date, 'l' || i, 'outros', 'conta', 'despesa', 1
    from generate_series(1, 29999 - (select count(*) from public.natus_transacoes where user_id = v_eu)::int) i;

  alter table public.natus_contas enable trigger user;
  alter table public.natus_metas_financeiras enable trigger user;
  alter table public.natus_aportes_meta enable trigger user;
  alter table public.natus_transacoes enable trigger user;

  -- Entrar como o usuário logado ---------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_eu, 'role', 'authenticated')::text, true);

  -- Contas: 199 aceita (vira 200), a 201ª não ---------------------------------
  -- Um comando que passa do teto volta INTEIRO (nenhuma das 2 linhas fica)
  esperado := esperado || 'contas_lote_que_estoura=P0001'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_contas (banco, nome, tipo) values ('banco', 'lote1', 'corrente'), ('banco', 'lote2', 'corrente');
    obtido := obtido || 'contas_lote_que_estoura=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('contas_lote_que_estoura=' || sqlstate);
  end;
  esperado := esperado || 'contas_lote_nada_gravado=0'::text;
  obtido := obtido || ('contas_lote_nada_gravado=' || (select count(*) from public.natus_contas where user_id = v_eu and nome like 'lote%'));

  select count(*) into v_antes from public.natus_audit_log where user_id = v_eu;
  esperado := esperado || 'contas_abaixo_do_teto=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_contas (banco, nome, tipo) values ('banco', 'ultima', 'corrente');
    obtido := obtido || 'contas_abaixo_do_teto=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('contas_abaixo_do_teto=' || sqlstate);
  end;
  esperado := esperado || 'contas_user_id_preenchido=1'::text;
  obtido := obtido || ('contas_user_id_preenchido=' || (select count(*) from public.natus_contas where user_id = v_eu and nome = 'ultima'));
  select count(*) into v_depois from public.natus_audit_log where user_id = v_eu;
  esperado := esperado || 'historico_grava_abaixo_do_teto=1'::text;
  obtido := obtido || ('historico_grava_abaixo_do_teto=' || (v_depois - v_antes));
  esperado := esperado || 'contas_no_teto=P0001'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_contas (banco, nome, tipo) values ('banco', 'excedente', 'corrente');
    obtido := obtido || 'contas_no_teto=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('contas_no_teto=' || sqlstate);
  end;

  -- Metas: 499 aceita (vira 500), a 501ª não ----------------------------------
  esperado := esperado || 'metas_abaixo_do_teto=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_metas_financeiras (nome, categoria, valor_alvo, data_alvo)
      values ('ultima', 'outros', 100, current_date + 30);
    obtido := obtido || 'metas_abaixo_do_teto=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('metas_abaixo_do_teto=' || sqlstate);
  end;
  esperado := esperado || 'metas_no_teto=P0001'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_metas_financeiras (nome, categoria, valor_alvo, data_alvo)
      values ('excedente', 'outros', 100, current_date + 30);
    obtido := obtido || 'metas_no_teto=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('metas_no_teto=' || sqlstate);
  end;

  -- Aportes: 4999 aceita (vira 5000), o 5001º não -----------------------------
  esperado := esperado || 'aportes_abaixo_do_teto=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_aportes_meta (user_id, meta_id, data, valor) values (v_eu, v_meta, current_date, 1);
    obtido := obtido || 'aportes_abaixo_do_teto=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('aportes_abaixo_do_teto=' || sqlstate);
  end;
  esperado := esperado || 'aportes_no_teto=P0001'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_aportes_meta (user_id, meta_id, data, valor) values (v_eu, v_meta, current_date, 1);
    obtido := obtido || 'aportes_no_teto=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('aportes_no_teto=' || sqlstate);
  end;

  -- Lançamentos: 29999 aceita (vira 30000), o 30001º não ----------------------
  esperado := esperado || 'transacoes_abaixo_do_teto=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_transacoes (data, descricao, categoria, conta, tipo, valor)
      values (current_date, 'ultimo', 'outros', 'conta', 'despesa', 1);
    obtido := obtido || 'transacoes_abaixo_do_teto=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('transacoes_abaixo_do_teto=' || sqlstate);
  end;
  esperado := esperado || 'transacoes_no_teto=P0001'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_transacoes (data, descricao, categoria, conta, tipo, valor)
      values (current_date, 'excedente', 'outros', 'conta', 'despesa', 1);
    obtido := obtido || 'transacoes_no_teto=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('transacoes_no_teto=' || sqlstate);
  end;

  -- Histórico: no teto de 30 mil linhas, para de gravar e NÃO derruba o UPDATE
  -- A contagem do histórico fica em cache dentro da transação; zera para o
  -- teste enxergar as 30 mil linhas que acabou de gravar.
  perform set_config('natus.hist_cheio_' || replace(v_eu::text, '-', ''), '', true);
  select count(*) into v_n from public.natus_audit_log where user_id = v_eu;
  insert into public.natus_audit_log (user_id, tabela, operacao, registro_id)
    select v_eu, 'public.natus_contas', 'INSERT', gen_random_uuid()
    from generate_series(1, 30000 - v_n);
  select count(*) into v_antes from public.natus_audit_log where user_id = v_eu;
  esperado := esperado || 'historico_cheio_update=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    update public.natus_contas set nome = 'renomeada' where user_id = v_eu and nome = 'ultima';
    obtido := obtido || 'historico_cheio_update=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('historico_cheio_update=' || sqlstate);
  end;
  select count(*) into v_depois from public.natus_audit_log where user_id = v_eu;
  esperado := esperado || 'historico_cheio_nao_grava=0'::text;
  obtido := obtido || ('historico_cheio_nao_grava=' || (v_depois - v_antes));
  esperado := esperado || 'historico_cheio_update_valeu=1'::text;
  obtido := obtido || ('historico_cheio_update_valeu=' || (select count(*) from public.natus_contas where user_id = v_eu and nome = 'renomeada'));

  -- Resultado -----------------------------------------------------------------
  for i in 1..array_length(esperado, 1) loop
    if esperado[i] is distinct from obtido[i] then
      falhas := falhas || ('esperado ' || esperado[i] || ', veio ' || coalesce(obtido[i], '(nada)'));
    end if;
  end loop;
  if array_length(falhas, 1) is null then
    raise exception 'teto: % de % ok (tudo desfeito)', array_length(esperado, 1), array_length(esperado, 1);
  else
    raise exception 'teto: FALHOU (tudo desfeito) | %', array_to_string(falhas, ' | ');
  end if;
end
$teste$;
