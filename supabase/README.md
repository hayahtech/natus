# Supabase — Natus

Migrations versionadas e auditoria de seguranca para o projeto Natus.

## Estrutura

```
supabase/
├── README.md
└── migrations/
    ├── 20260524000001_initial_schema.sql   # tabelas + indices + triggers
    ├── 20260524000002_enable_rls.sql       # RLS + policies por user_id
    ├── 20260524000003_functions.sql        # RPCs com SECURITY DEFINER
    ├── 20260524000004_rate_limit.sql       # rate limit de AUTH, pre-login (tabela + RPC)
    ├── 20260524000005_audit_log.sql        # audit log + triggers automaticos (LGPD)
    ├── 20260914190000_renomeia_rate_limit_para_auth_rate_limit.sql  # desfaz quase-colisao de nome com natus_rate_limits (plural)
    ├── 20260921131500_fix_policy_roles_public_to_authenticated.sql # policies estavam em roles:{public}, corrigido para {authenticated}
    ├── 20261031120000_natus_registros.sql   # investimentos, consorcios e familia (JSON por item)
    ├── 20261031150000_natus_pessoa_dono.sql # pessoa_id (dono) em transacoes/contas/metas + trigger de validacao
    ├── 20261031160000_natus_registros_mais_tipos.sql # tipos divida, compra_planejada, garantia, seguro, documento
    ├── 20261114000000_baseline_rate_limits.sql # BASELINE: natus_rate_limits + 4 funcoes + 3 triggers que so existiam em producao (nao foi executada la)
    ├── 20261114010000_lote_scorecard.sql      # novos tipos de registro, limite de insercao 30->1000/min, revoke em natus_rate_limits, natus_excluir_conta()
    ├── 20261212120000_retencao_audit_log_12_meses.sql  # natus_audit_log guardado por 12 meses; limpeza diaria no pg_cron (natus-purgar-audit-log)
    ├── 20261212130000_force_rls_restantes.sql  # FORCE RLS nas 6 tabelas que faltavam (todas as natus_* agora)
    ├── 20261212140000_revoke_anon_tabelas.sql  # anon sem grant em nenhuma natus_* (igual a natus_registros)
    ├── 20261212150000_limpeza_auth_rate_limit.sql  # e-mails do limite de login apagados apos 24 h (pg_cron natus-purgar-auth-rate-limit)
    ├── 20261212160000_blindagem_auditoria.sql  # auditoria 12/12: sem TRUNCATE/TRIGGER/REFERENCES, audit so leitura, aporte so em meta propria, limite de login no servidor, limite de insercao em registros/aportes
    └── 20261212180000_teto_total_por_usuario.sql  # teto TOTAL por usuario (200 contas, 500 metas, 5 mil aportes, 30 mil lancamentos) por comando; historico para de gravar no teto (30 mil linhas/usuario, 64 MiB)
```

## Auditoria de RLS

Todas as tabelas `public.natus_*` ficam isoladas por `auth.uid() = user_id`:

| Tabela | RLS | FORCE RLS | SELECT | INSERT | UPDATE | DELETE | Observacao |
|--------|-----|-----------|--------|--------|--------|--------|------------|
| `natus_contas` | ✅ | ✅ | dono | dono | dono | dono | — |
| `natus_transacoes` | ✅ | ✅ | dono | dono | dono | dono | — |
| `natus_metas_financeiras` | ✅ | ✅ | dono | dono | dono | dono | — |
| `natus_aportes_meta` | ✅ | ✅ | dono | dono* | — | dono | INSERT valida dono da meta (desde 12/12/2026: antes so `user_id`, a policy do banco nao era a da migration 002). Sem policy de UPDATE: o app nao edita aporte |
| `natus_registros` | ✅ | ✅ | dono | dono | dono | dono | Itens em `dados jsonb`, separados por `tipo` (investimento, consorcio, familia_*, divida, compra_planejada, garantia, seguro, documento, recorrente, regra_categoria, cenario_aposentadoria, orcamento); dinheiro dentro de `dados` e inteiro em centavos; `user_id` default `auth.uid()` |
| `natus_audit_log` | ✅ | ✅ | dono | trigger | — | — | Somente leitura pelo usuario |
| `natus_auth_rate_limit` | ✅ | ✅ | — | — | — | — | Sem grant para roles (acesso via RPC). Renomeada de `natus_rate_limit` em 14/09/2026 pra parar de quase-colidir com `natus_rate_limits` (plural, abaixo) |

`FORCE ROW LEVEL SECURITY` faz o dono da tabela tambem passar pelas politicas. Desde 12/12/2026 (migration `20261212130000`) esta ligado em todas as `natus_*`, inclusive `natus_rate_limits`, conferido no banco. Hoje o efeito pratico e nulo: o dono e `postgres`, que tem BYPASSRLS, e BYPASSRLS vale mesmo com FORCE. Fica como protecao caso o dono mude.

`anon` (sem login) nao tem grant em nenhuma tabela `natus_*` desde 12/12/2026 (migration `20261212140000`). Tabela nova do natus nasce com `revoke all ... from anon`, porque o Supabase da ALL ao `anon` por padrao.

`authenticated` nao tem TRUNCATE, TRIGGER nem REFERENCES em nenhuma `natus_*` desde 12/12/2026 (migration `20261212160000`). **TRUNCATE ignora RLS**: com ele, qualquer caminho de SQL como `authenticated` em qualquer app do banco apagaria os dados de todos. O Supabase da esses tres por padrao a tabela nova, entao tabela nova do natus nasce com `revoke truncate, trigger, references ... from authenticated`. Em `natus_audit_log` o `authenticated` so tem SELECT.

## Modo casal (um login, varias pessoas)

`natus_transacoes`, `natus_contas` e `natus_metas_financeiras` tem `pessoa_id` (FK para `natus_registros`, `on delete set null`).
NULL = do casal/da casa. O trigger `natus_validar_pessoa` (SECURITY INVOKER) recusa id que nao seja um
`familia_membro` do proprio usuario — a FK sozinha aceitaria registro de outro usuario, porque checagem de FK ignora RLS.
Investimentos e consorcios guardam o dono em `natus_registros.dados->>'pessoaId'`.

## Funcoes RPC

| Funcao | Tipo | Quem chama | Descricao |
|--------|------|------------|-----------|
| `natus_check_auth_rate_limit(text, int, int)` | SECURITY DEFINER | anon, authenticated | Rate limit **pre-login** por e-mail. Retorna `void`, lanca `P0001` se estourar. Desde 12/12/2026 o limite e do servidor (5/min; `p_max` e `p_janela_segs` sao ignorados), so aceita `auth:login:<e-mail>` (outra chave = `22023`) e para de gravar chave nova acima de 20 mil linhas, para ninguem encher o banco sem login. E cortesia: quem chama o Auth direto pula a funcao; quem barra forca bruta e o limite do proprio Auth |
| `natus_check_rate_limit(text, int, int)` | SECURITY DEFINER | 3 triggers (nao o app) | Rate limit **pos-login** por `auth.uid()`, tabela `natus_rate_limits` (plural). Retorna `boolean`. Versionada no baseline de 14/11/2026. ⚠️ **nao mudar a assinatura nem o retorno** |
| `natus_incrementar_valor_meta(uuid, numeric)` | SECURITY DEFINER | authenticated | Update atomico do valor acumulado em metas; so meta do proprio usuario; valor zero ou negativo = `22023` |
| `natus_purgar_audit_log()` | SECURITY DEFINER | service_role | Remove registros > 12 meses; roda todo dia 03:17 UTC no pg_cron (`natus-purgar-audit-log`) |
| `natus_purgar_auth_rate_limit()` | SECURITY DEFINER | service_role | Remove janelas de limite de login > 24 h (e-mail digitado); roda todo dia 03:23 UTC no pg_cron (`natus-purgar-auth-rate-limit`) |
| `natus_teto_excedido(regclass, uuid, int)` | SECURITY DEFINER | triggers (ninguem de fora) | `true` se o usuario tem **mais de** N linhas na tabela. Uma consulta fixa por tabela (contas, metas, aportes, transacoes, audit_log); outra tabela = `22023`. Consulta montada com `format()` custou 17x no tempo de insercao (medido): nao voltar |
| `natus_historico_cheio(uuid, int, bigint)` | SECURITY DEFINER | `natus_audit_trigger` | Historico cheio? Tamanho da tabela a cada linha (barato) + contagem do usuario **uma vez por transacao**, em variavel local (`natus.hist_cheio_<uuid>`, some no COMMIT) |
| `natus_teto_total()` | SECURITY DEFINER | triggers `trg_natus_teto_*` | Gatilho generico de teto; argumentos = maximo e nome para a mensagem (`P0001`, em portugues) |
| `natus_excluir_conta()` | SECURITY DEFINER | authenticated | Apaga TODOS os dados `natus_*` do usuario logado numa transacao (LGPD Art. 18, VI). Nao apaga `auth.users`: o login e compartilhado com os outros apps do banco |

## Triggers

| Trigger | Tabela | Evento | Acao | Versionado |
|---------|--------|--------|------|------------|
| `trg_audit_natus_transacoes` | natus_transacoes | INSERT/UPDATE/DELETE | Registra em natus_audit_log (para de gravar no teto do historico, sem erro) | ✅ 005, teto em 20261212180000 |
| `trg_audit_natus_contas` | natus_contas | INSERT/UPDATE/DELETE | Registra em natus_audit_log (idem) | ✅ 005 |
| `trg_audit_natus_metas` | natus_metas_financeiras | INSERT/UPDATE/DELETE | Registra em natus_audit_log (idem) | ✅ 005 |
| `trg_natus_contas_rate_limit` | natus_contas | BEFORE INSERT | Rate limit + seta `user_id`/timestamps | ✅ baseline 20261114 |
| `trg_natus_metas_rate_limit` | natus_metas_financeiras | BEFORE INSERT | Rate limit + seta `user_id`/timestamps | ✅ baseline 20261114 |
| `trg_natus_transacoes_rate_limit` | natus_transacoes | BEFORE INSERT | Rate limit + seta `user_id`/timestamps | ✅ baseline 20261114 |
| `trg_natus_registros_rate_limit` | natus_registros | BEFORE INSERT | 300 por minuto e 5 mil itens por usuario | ✅ 20261212160000 |
| `trg_natus_aportes_rate_limit` | natus_aportes_meta | BEFORE INSERT | 60 por minuto | ✅ 20261212160000 |
| `trg_natus_teto_contas` | natus_contas | AFTER INSERT (por comando) | Mais de 200 por usuario desfaz o comando inteiro (`P0001`) | ✅ 20261212180000 |
| `trg_natus_teto_metas` | natus_metas_financeiras | AFTER INSERT (por comando) | Mais de 500 por usuario | ✅ 20261212180000 |
| `trg_natus_teto_aportes` | natus_aportes_meta | AFTER INSERT (por comando) | Mais de 5 mil por usuario | ✅ 20261212180000 |
| `trg_natus_teto_transacoes` | natus_transacoes | AFTER INSERT (por comando) | Mais de 30 mil por usuario | ✅ 20261212180000 |

As tres ultimas linhas (e a tabela `natus_rate_limits`, plural) foram criadas pelo painel e ficaram sem migration ate 14/11/2026, quando entraram no baseline `20261114000000`. Sao esses triggers que preenchem `user_id`: sem eles o app nao grava. Limites: 5 contas, 10 metas e 1000 transacoes por minuto por usuario.

**Teto total (12/12/2026).** Limite por minuto nao limita o total: 1000 lancamentos por minuto sao ~1,4 milhao por dia, e cada UPDATE/DELETE grava uma copia em `natus_audit_log`, sem limite de taxa. O banco "rad" e compartilhado e o plano Free tem 500 MB, entao encher o Natus para os ~30 apps. Por isso: tetos por usuario (acima) conferidos **por comando**, uma leitura por lote, e o historico para de gravar com 30 mil linhas do usuario ou 64 MiB na tabela. O gatilho do historico nunca levanta erro: perder um evento de auditoria e aceitavel, derrubar a operacao nao. A retencao de 12 meses devolve o espaco. Medido no "rad" (1000 lancamentos de uma vez, usuario com 0 / 5000 linhas): antes 275 / 448 ms; versao com SQL montado por linha 4680 / 5716 ms; versao com consulta fixa por linha 605 / 1984 ms; versao final 350 / 406 ms.


## Como aplicar

### Em ambiente novo

```bash
supabase link --project-ref <ref>
supabase db push
```

### Em producao ja existente

⚠️ **Nunca rodar `migration repair --status applied` em bloco.** Foi o que causou o incidente de 17/08/2026: as migrations 004 e 005 foram marcadas como aplicadas sem nunca terem rodado. Resultado — `natus_audit_log` nao existia, o build quebrou em `tsc` e o deploy de producao ficou parado de 18/06 a 17/08.

Antes de marcar qualquer migration como aplicada, **verifique o efeito no banco**:

```sql
-- O que realmente existe (compare contra os arquivos de migration)
select 'table' as kind, table_name as name
  from information_schema.tables
  where table_schema='public' and table_name like 'natus_%'
union all
select 'function', routine_name
  from information_schema.routines
  where routine_schema='public' and routine_name like 'natus_%'
order by kind, name;
```

Marque como aplicada **uma por uma**, so as que a consulta acima confirmar:

```bash
supabase migration repair --status applied <timestamp>
```

## Verificacao pos-deploy

```sql
-- Tabelas sem RLS (deve retornar zero linhas)
select schemaname, tablename
from pg_tables
where schemaname = 'public'
  and tablename like 'natus_%'
  and not rowsecurity;

-- Tabelas natus sem nenhuma policy (deve retornar zero)
select t.tablename
from pg_tables t
where t.schemaname = 'public'
  and t.tablename like 'natus_%'
  and not exists (
    select 1 from pg_policies p
    where p.schemaname = t.schemaname and p.tablename = t.tablename
  );

-- Listar todas as policies aplicadas
select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename like 'natus_%'
order by tablename, cmd;

-- Verificar rate limit de auth funciona (deve lancar P0001 na 6a chamada)
select natus_check_auth_rate_limit('test:manual', 5, 60);
delete from natus_auth_rate_limit where chave = 'test:manual';

-- Auditoria: os 3 triggers de audit devem existir
select c.relname as tabela, t.tgname
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_proc p on p.oid = t.tgfoid
where p.proname = 'natus_audit_trigger' and not t.tgisinternal;
```

## Proximos passos

- [x] Ligar `FORCE ROW LEVEL SECURITY` em contas, transacoes, metas e aportes (12/12/2026, junto com `natus_auth_rate_limit` e `natus_rate_limits`)
- [x] Revogar EXECUTE de `natus_registros_touch()` e `natus_validar_pessoa()` para anon/authenticated (12/12/2026, migration `20261212160000`)
- [x] Teto total por usuario em contas, metas, aportes, lancamentos e historico (12/12/2026, migration `20261212180000`)
- [ ] Conectar Supabase MCP com token para automatizar `get_advisors` no CI
- [ ] Job semanal para detectar tabelas novas sem RLS (alerta via webhook)
- [ ] Migration para `natus_notificacoes` (push notifications PWA)
- [ ] Backup automatizado via `pg_dump` com schedule
