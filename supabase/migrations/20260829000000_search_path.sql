-- Fixa search_path das funcoes (linter de seguranca do Supabase:
-- function_search_path_mutable). ALTER apenas — NAO recria o corpo, entao nao
-- viola a regra "natus_check_rate_limit nao versionada aqui, nao sobrescrever"
-- do README. As 4 funcoes de rate limit (natus_check_rate_limit + 3 gatilhos)
-- seguem existindo so no banco; aqui so trancamos o search_path delas.
alter function natus_check_rate_limit(text, integer, integer) set search_path = public;
alter function natus_contas_rate_limit() set search_path = public;
alter function natus_metas_rate_limit() set search_path = public;
alter function natus_transacoes_rate_limit() set search_path = public;
alter function natus_incrementar_valor_meta(uuid, numeric) set search_path = public;
