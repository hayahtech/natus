-- ============================================================================
-- Conferência da migration 20261212160000_blindagem_auditoria.sql
-- ============================================================================
-- Rodar no "rad" pelo conector (execute_sql), DEPOIS da migration aplicada
-- (antes dela, o teste acusa cada brecha que a migration fecha).
-- Termina SEMPRE com erro de propósito: o erro desfaz tudo o que o teste gravou
-- (meta, aporte, registro, contadores). A resposta está na mensagem:
--   "blindagem: 19 de 19 ok"            → tudo certo
--   "blindagem: FALHOU ... | item=..."  → o item que fugiu do esperado
-- Usa dois logins que já existem (o primeiro dono de natus_registros e outro
-- qualquer de auth.users) só dentro da transação desfeita.
-- ============================================================================
do $teste$
declare
  v_eu uuid := (select user_id from public.natus_registros limit 1);
  v_outro uuid;
  v_meta_outro uuid;
  v_meta_minha uuid;
  v_ultimo text;
  v_n int;
  esperado text[] := '{}';
  obtido text[] := '{}';
  falhas text[] := '{}';
begin
  if v_eu is null then
    raise exception 'blindagem: sem usuário em natus_registros para testar';
  end if;
  select id into v_outro from auth.users where id <> v_eu limit 1;

  -- Privilégios ----------------------------------------------------------------
  esperado := esperado || 'truncate_authenticated=false'::text;
  obtido := obtido || ('truncate_authenticated=' || (
    select coalesce(bool_or(has_table_privilege('authenticated', c.oid, 'TRUNCATE')), false)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname like 'natus\_%' and c.relkind = 'r'));

  esperado := esperado || 'historico_escrita=false'::text;
  obtido := obtido || ('historico_escrita=' || (
    has_table_privilege('authenticated', 'public.natus_audit_log', 'INSERT')
    or has_table_privilege('authenticated', 'public.natus_audit_log', 'UPDATE')
    or has_table_privilege('authenticated', 'public.natus_audit_log', 'DELETE'))::text);

  esperado := esperado || 'historico_leitura=true'::text;
  obtido := obtido || ('historico_leitura=' || has_table_privilege('authenticated', 'public.natus_audit_log', 'SELECT')::text);

  esperado := esperado || 'exec_gatilhos=false'::text;
  obtido := obtido || ('exec_gatilhos=' || (
    has_function_privilege('anon', 'public.natus_registros_touch()', 'EXECUTE')
    or has_function_privilege('anon', 'public.natus_validar_pessoa()', 'EXECUTE')
    or has_function_privilege('authenticated', to_regprocedure('public.natus_registros_rate_limit()'), 'EXECUTE')
    or has_function_privilege('authenticated', to_regprocedure('public.natus_aportes_rate_limit()'), 'EXECUTE'))::text);

  esperado := esperado || 'login_rpc_anon=true'::text;
  obtido := obtido || ('login_rpc_anon=' || has_function_privilege('anon', 'public.natus_check_auth_rate_limit(text,int,int)', 'EXECUTE')::text);

  -- Limite de login, sem login ----------------------------------------------------
  esperado := esperado || 'chave_inventada=22023'::text;
  begin
    perform set_config('role', 'anon', true);
    perform public.natus_check_auth_rate_limit('lixo', 5, 60);
    obtido := obtido || 'chave_inventada=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('chave_inventada=' || sqlstate);
  end;

  esperado := esperado || 'chave_cadastro=22023'::text;
  begin
    perform set_config('role', 'anon', true);
    perform public.natus_check_auth_rate_limit('auth:signup:a@b.com', 5, 60);
    obtido := obtido || 'chave_cadastro=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('chave_cadastro=' || sqlstate);
  end;

  -- O cliente pede 1000 por segundo; o servidor manda: barra na 6ª
  esperado := esperado || 'login_seis_vezes=P0001 apos 5'::text;
  begin
    perform set_config('role', 'anon', true);
    for i in 1..6 loop
      perform public.natus_check_auth_rate_limit('auth:login:sonda@teste.invalid', 1000, 1);
      v_ultimo := i::text;
    end loop;
    obtido := obtido || ('login_seis_vezes=passou ' || v_ultimo);
    execute 'reset role';
  exception when others then obtido := obtido || ('login_seis_vezes=' || sqlstate || ' apos ' || coalesce(v_ultimo, '0'));
  end;

  -- Meta de outro usuário (gravada como dono, com o login dele nas claims) -------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_outro, 'role', 'authenticated')::text, true);
  insert into public.natus_metas_financeiras (nome, categoria, valor_alvo, data_alvo, status)
    values ('sonda', 'outros', 100, current_date + 30, 'em_andamento') returning id into v_meta_outro;

  perform set_config('request.jwt.claims', json_build_object('sub', v_eu, 'role', 'authenticated')::text, true);

  esperado := esperado || 'meta_minha=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_metas_financeiras (nome, categoria, valor_alvo, data_alvo, status)
      values ('sonda', 'outros', 100, current_date + 30, 'em_andamento') returning id into v_meta_minha;
    obtido := obtido || 'meta_minha=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('meta_minha=' || sqlstate);
  end;

  esperado := esperado || 'aporte_meta_alheia=42501'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_aportes_meta (user_id, meta_id, data, valor) values (v_eu, v_meta_outro, current_date, 10);
    obtido := obtido || 'aporte_meta_alheia=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('aporte_meta_alheia=' || sqlstate);
  end;

  esperado := esperado || 'aporte_meta_minha=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_aportes_meta (user_id, meta_id, data, valor) values (v_eu, v_meta_minha, current_date, 10);
    obtido := obtido || 'aporte_meta_minha=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('aporte_meta_minha=' || sqlstate);
  end;

  esperado := esperado || 'aporte_negativo=22023'::text;
  begin
    perform set_config('role', 'authenticated', true);
    perform public.natus_incrementar_valor_meta(v_meta_minha, -5);
    obtido := obtido || 'aporte_negativo=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('aporte_negativo=' || sqlstate);
  end;

  esperado := esperado || 'aporte_positivo=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    perform public.natus_incrementar_valor_meta(v_meta_minha, 10);
    obtido := obtido || 'aporte_positivo=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('aporte_positivo=' || sqlstate);
  end;

  -- Registros -------------------------------------------------------------------
  esperado := esperado || 'registro_normal=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_registros (tipo, dados) values ('orcamento', '{"sonda":1}');
    obtido := obtido || 'registro_normal=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('registro_normal=' || sqlstate);
  end;

  -- 48 KB: passava no limite antigo (64 KB), não passa no novo (16 KB)
  esperado := esperado || 'registro_48kb=23514'::text;
  begin
    perform set_config('role', 'authenticated', true);
    insert into public.natus_registros (tipo, dados)
      values ('orcamento', jsonb_build_object('x', (select string_agg(md5(i::text), '') from generate_series(1, 1500) i)));
    obtido := obtido || 'registro_48kb=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('registro_48kb=' || sqlstate);
  end;

  -- Usuário logado não apaga em massa nem mexe no histórico ------------------------
  -- Só tenta de verdade quando o privilégio já não existe: com ele, o TRUNCATE
  -- apagaria a tabela de todos (seria desfeito, mas não se arrisca).
  esperado := esperado || 'truncate=42501'::text;
  if has_table_privilege('authenticated', 'public.natus_transacoes', 'TRUNCATE') then
    obtido := obtido || 'truncate=privilegio aberto'::text;
  else
    begin
      perform set_config('role', 'authenticated', true);
      execute 'truncate public.natus_transacoes';
      obtido := obtido || 'truncate=aceitou'::text;
      execute 'reset role';
    exception when others then obtido := obtido || ('truncate=' || sqlstate);
    end;
  end if;

  esperado := esperado || 'apagar_historico=42501'::text;
  begin
    perform set_config('role', 'authenticated', true);
    delete from public.natus_audit_log where user_id = v_eu;
    obtido := obtido || 'apagar_historico=aceitou'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('apagar_historico=' || sqlstate);
  end;

  esperado := esperado || 'ler_historico=ok'::text;
  begin
    perform set_config('role', 'authenticated', true);
    select count(*) into v_n from public.natus_audit_log;
    obtido := obtido || 'ler_historico=ok'::text;
    execute 'reset role';
  exception when others then obtido := obtido || ('ler_historico=' || sqlstate);
  end;

  -- Os dois gatilhos novos contaram as inserções acima
  esperado := esperado || 'contadores_novos=2'::text;
  select count(*) into v_n from public.natus_rate_limits
    where user_id = v_eu and action in ('insert_registro', 'insert_aporte');
  obtido := obtido || ('contadores_novos=' || v_n);

  for i in 1..array_length(esperado, 1) loop
    if esperado[i] is distinct from obtido[i] then
      falhas := falhas || ('esperado ' || esperado[i] || ', veio ' || coalesce(obtido[i], '(nada)'));
    end if;
  end loop;

  if array_length(falhas, 1) is null then
    raise exception 'blindagem: % de % ok (tudo desfeito)', array_length(esperado, 1), array_length(esperado, 1);
  else
    raise exception 'blindagem: FALHOU (tudo desfeito) | %', array_to_string(falhas, ' | ');
  end if;
end
$teste$;
