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
    ├── 20260524000004_rate_limit.sql       # rate limit server-side (tabela + RPC)
    └── 20260524000005_audit_log.sql        # audit log + triggers automaticos (LGPD)
```

## Auditoria de RLS

Todas as tabelas `public.natus_*` ficam isoladas por `auth.uid() = user_id`:

| Tabela | RLS | FORCE RLS | SELECT | INSERT | UPDATE | DELETE | Observacao |
|--------|-----|-----------|--------|--------|--------|--------|------------|
| `natus_contas` | ✅ | ✅ | dono | dono | dono | dono | — |
| `natus_transacoes` | ✅ | ✅ | dono | dono | dono | dono | — |
| `natus_metas_financeiras` | ✅ | ✅ | dono | dono | dono | dono | — |
| `natus_aportes_meta` | ✅ | ✅ | dono | dono* | dono | dono | INSERT valida dono da meta |
| `natus_audit_log` | ✅ | ✅ | dono | trigger | — | — | Somente leitura pelo usuario |
| `natus_rate_limit` | — | — | — | — | — | — | Sem grant para roles (acesso via RPC) |

`FORCE ROW LEVEL SECURITY` impede bypass por roles privilegiadas.

## Funcoes RPC

| Funcao | Tipo | Quem chama | Descricao |
|--------|------|------------|-----------|
| `natus_check_rate_limit(text, int, int)` | SECURITY DEFINER | anon, authenticated | Incrementa contador e lanca erro se limite excedido |
| `natus_incrementar_valor_meta(uuid, numeric)` | SECURITY DEFINER | authenticated | Update atomico do valor acumulado em metas |
| `natus_purgar_audit_log()` | SECURITY DEFINER | authenticated | Remove registros > 5 anos (LGPD Art. 16) |

## Triggers

| Trigger | Tabela | Evento | Acao |
|---------|--------|--------|------|
| `trg_audit_natus_transacoes` | natus_transacoes | INSERT/UPDATE/DELETE | Registra em natus_audit_log |
| `trg_audit_natus_contas` | natus_contas | INSERT/UPDATE/DELETE | Registra em natus_audit_log |
| `trg_audit_natus_metas` | natus_metas_financeiras | INSERT/UPDATE/DELETE | Registra em natus_audit_log |

## Como aplicar

### Em ambiente novo

```bash
supabase link --project-ref <ref>
supabase db push
```

### Em producao ja existente

Se as tabelas ja foram criadas via dashboard, registre as migrations sem reaplicar:

```bash
supabase migration repair --status applied 20260524000001
supabase migration repair --status applied 20260524000002
supabase migration repair --status applied 20260524000003
supabase migration repair --status applied 20260524000004
supabase migration repair --status applied 20260524000005
```

Depois rode apenas a migration de RLS (idempotente):

```bash
psql "$DATABASE_URL" -f supabase/migrations/20260524000002_enable_rls.sql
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

-- Verificar rate limit funciona (deve retornar erro na 6a chamada)
select natus_check_rate_limit('test:manual', 5, 60);
```

## Proximos passos

- [ ] Conectar Supabase MCP com token para automatizar `get_advisors` no CI
- [ ] Job semanal para detectar tabelas novas sem RLS (alerta via webhook)
- [ ] Migration para `natus_notificacoes` (push notifications PWA)
- [ ] Backup automatizado via `pg_dump` com schedule
