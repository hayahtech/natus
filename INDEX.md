# Índice — Natus

Sumário do projeto: o que é, onde está cada coisa, como rodar. Arquivo novo de tela, migration, teste ou documento entra aqui no mesmo commit. O teste [src/test/indice.test.ts](src/test/indice.test.ts) reprova link quebrado e migration fora da lista.

**Natus — Gestão Financeira Pessoal (PF).** React + TS + Vite + Supabase ("rad", tabelas `natus_*`). Produção: https://natus-lime.vercel.app (projeto Vercel `natus`, deploy manual com `vercel deploy --prod`). Tem usuário real, então mudança passa por branch → PR → `/crivo` → merge → deploy.

## Regras e documentos
| O quê | Onde |
| --- | --- |
| Regras de trabalho do projeto (fontes, modos, dinheiro em centavos, exclusão, retenção) | [CLAUDE.md](CLAUDE.md) |
| Arquitetura: camadas, fluxo de dados, por que não há store | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Apresentação e instruções gerais | [README.md](README.md) |
| Histórico de versões | [CHANGELOG.md](CHANGELOG.md) |
| Licença (MIT) | [LICENSE](LICENSE) |
| Nota do projeto e fila de próximos ajustes | [SCORECARD.md](SCORECARD.md) |
| Estado do TypeScript `strict` | [TYPESCRIPT_STRICT.md](TYPESCRIPT_STRICT.md) |
| Plano de endurecimento: rate limit, TypeScript, histórico de alterações (05/2026) | [docs/superpowers/plans/2026-05-24-hardening-rate-limit-typescript-auditlog.md](docs/superpowers/plans/2026-05-24-hardening-rate-limit-typescript-auditlog.md) |
| LGPD: registro das operações de tratamento (art. 37) | [docs/lgpd/registro-operacoes.md](docs/lgpd/registro-operacoes.md) |
| LGPD: plano de resposta a incidente de segurança (art. 48) | [docs/lgpd/plano-incidentes.md](docs/lgpd/plano-incidentes.md) |

## Como rodar
| O quê | Comando |
| --- | --- |
| Servidor local (porta 5205, entrada `natus` no `launch.json` da raiz) | `npm run dev` |
| Typecheck | `npm run typecheck` |
| Lint | `npm run lint` |
| Testes unitários (Vitest) | `npm test` |
| Testes de ponta a ponta (Playwright) | `npm run test:e2e` |
| Build de produção | `npm run build` |
| CI no GitHub Actions (lint, typecheck, testes, build) | [.github/workflows/ci.yml](.github/workflows/ci.yml) |
| Verificação antes do commit (lint-staged) | [.husky/pre-commit](.husky/pre-commit) |
| Cabeçalhos de segurança, CSP e cache em produção | [vercel.json](vercel.json) |
| Bloqueio de indexação | [public/robots.txt](public/robots.txt) |
| Contato para relato de falha de segurança (`/.well-known/security.txt`) | `public/.well-known/security.txt` (sem link: o guarda do índice não enxerga pasta com ponto) |

## Telas e rotas
| Rota | Tela |
| --- | --- |
| `/` | [src/pages/Dashboard.tsx](src/pages/Dashboard.tsx) |
| `/movimentacoes` | [src/pages/financeiro/Movimentacoes.tsx](src/pages/financeiro/Movimentacoes.tsx) |
| `/contas` | [src/pages/financeiro/Contas.tsx](src/pages/financeiro/Contas.tsx) |
| `/recorrentes` | [src/pages/financeiro/Recorrentes.tsx](src/pages/financeiro/Recorrentes.tsx) |
| `/regras-categoria` | [src/pages/financeiro/RegrasCategoria.tsx](src/pages/financeiro/RegrasCategoria.tsx) |
| `/importar-extrato` (OFX e CSV, lidos no navegador) | [src/pages/financeiro/ImportarExtrato.tsx](src/pages/financeiro/ImportarExtrato.tsx) |
| `/orcamento-familiar` | [src/pages/financeiro/OrcamentoFamiliar.tsx](src/pages/financeiro/OrcamentoFamiliar.tsx) |
| `/metas` | [src/pages/financeiro/MetasFinanceiras.tsx](src/pages/financeiro/MetasFinanceiras.tsx) |
| `/compras-planejadas` | [src/pages/financeiro/ComprasPlanejadas.tsx](src/pages/financeiro/ComprasPlanejadas.tsx) |
| `/dividas` | [src/pages/financeiro/Dividas.tsx](src/pages/financeiro/Dividas.tsx) |
| `/analise-gastos` | [src/pages/financeiro/AnaliseGastos.tsx](src/pages/financeiro/AnaliseGastos.tsx) |
| `/saude-financeira` | [src/pages/financeiro/SaudeFinanceira.tsx](src/pages/financeiro/SaudeFinanceira.tsx) |
| `/investimentos` | [src/pages/financeiro/Investimentos.tsx](src/pages/financeiro/Investimentos.tsx) |
| `/aposentadoria` | [src/pages/financeiro/Aposentadoria.tsx](src/pages/financeiro/Aposentadoria.tsx) |
| `/consorcios` | [src/pages/financeiro/Consorcios.tsx](src/pages/financeiro/Consorcios.tsx) |
| `/protecao-garantias` | [src/pages/financeiro/ProtecaoGarantias.tsx](src/pages/financeiro/ProtecaoGarantias.tsx) |
| `/familia` | [src/pages/financeiro/Familia.tsx](src/pages/financeiro/Familia.tsx) |
| `/relatorios/irpf` | [src/pages/relatorios/IRPF.tsx](src/pages/relatorios/IRPF.tsx) |
| `/relatorios/doacoes` | [src/pages/relatorios/DoacoesExercicio.tsx](src/pages/relatorios/DoacoesExercicio.tsx) |
| `/relatorios/gastos-por-pessoa` | [src/pages/relatorios/GastosPorPessoa.tsx](src/pages/relatorios/GastosPorPessoa.tsx) |
| `/minha-conta` (exportar e excluir dados) | [src/pages/MinhaConta.tsx](src/pages/MinhaConta.tsx) |
| `/login` | [src/pages/Login.tsx](src/pages/Login.tsx) |
| `/privacidade` (sem login) | [src/pages/Privacidade.tsx](src/pages/Privacidade.tsx) |
| qualquer outra (404) | [src/pages/NotFound.tsx](src/pages/NotFound.tsx) |
| Declaração das rotas | [src/App.tsx](src/App.tsx) |
| Moldura e menu lateral | [src/components/AppLayout.tsx](src/components/AppLayout.tsx) · [src/components/AppSidebar.tsx](src/components/AppSidebar.tsx) |
| Efeitos visuais centralizados (holofote, sombras, grão, relevo) | [src/index.css](src/index.css) |

## Onde mora cada regra
| Regra | Onde |
| --- | --- |
| Dinheiro em centavos: ler, somar, formatar | [src/lib/dinheiro.ts](src/lib/dinheiro.ts) |
| Conversão centavos ↔ reais do banco (único ponto) | [src/api/mappers.ts](src/api/mappers.ts) |
| Leitura de dados do servidor | [src/hooks/useTransacoes.ts](src/hooks/useTransacoes.ts) · [src/hooks/useContas.ts](src/hooks/useContas.ts) · [src/hooks/useMetas.ts](src/hooks/useMetas.ts) · [src/hooks/useRegistros.ts](src/hooks/useRegistros.ts) |
| Validação de formulários | [src/lib/schemas.ts](src/lib/schemas.ts) · [src/lib/validators.ts](src/lib/validators.ts) |
| Cálculo do IRPF | [src/lib/irpf.ts](src/lib/irpf.ts) |
| Leitura de extrato OFX/CSV | [src/lib/extrato.ts](src/lib/extrato.ts) |
| Nota de corretagem | [src/lib/parseNotaCorretagem.ts](src/lib/parseNotaCorretagem.ts) |
| Categorias e auto-categorização | [src/lib/categorias.ts](src/lib/categorias.ts) · [src/lib/auto-categorizacao.ts](src/lib/auto-categorizacao.ts) |
| Lançamentos recorrentes | [src/lib/recorrentes.ts](src/lib/recorrentes.ts) |
| Acerto da divisão entre os dois membros da família | [src/lib/acerto.ts](src/lib/acerto.ts) |
| Indicadores do painel e saúde financeira | [src/lib/painel.ts](src/lib/painel.ts) · [src/lib/saude.ts](src/lib/saude.ts) |
| Dono do lançamento (pessoa da família) | [src/lib/pessoa.ts](src/lib/pessoa.ts) |
| Login e limite de tentativas | [src/hooks/useAuth.tsx](src/hooks/useAuth.tsx) · [src/lib/rate-limiter.ts](src/lib/rate-limiter.ts) |
| Exportação de dados (LGPD) | [src/lib/export.ts](src/lib/export.ts) |
| Cópia cifrada no aparelho | [src/lib/secure-storage.ts](src/lib/secure-storage.ts) |
| Cliente Supabase e tipos do banco | [src/lib/supabase.ts](src/lib/supabase.ts) · [src/integrations/supabase/types.ts](src/integrations/supabase/types.ts) |

## Banco (Supabase "rad", prefixo `natus_`)
Leia [supabase/README.md](supabase/README.md) antes de qualquer mudança: auditoria de RLS, funções e o incidente das migrations marcadas sem rodar.

| Migration | O que faz |
| --- | --- |
| [20260524000001_initial_schema.sql](supabase/migrations/20260524000001_initial_schema.sql) | Tabelas, índices e gatilhos |
| [20260524000002_enable_rls.sql](supabase/migrations/20260524000002_enable_rls.sql) | RLS e políticas por `user_id` |
| [20260524000003_functions.sql](supabase/migrations/20260524000003_functions.sql) | Funções `SECURITY DEFINER` |
| [20260524000004_rate_limit.sql](supabase/migrations/20260524000004_rate_limit.sql) | Limite de tentativas de login |
| [20260524000005_audit_log.sql](supabase/migrations/20260524000005_audit_log.sql) | Histórico de alterações e gatilhos |
| [20260829000000_search_path.sql](supabase/migrations/20260829000000_search_path.sql) | `search_path` fixo nas funções |
| [20260914190000_renomeia_rate_limit_para_auth_rate_limit.sql](supabase/migrations/20260914190000_renomeia_rate_limit_para_auth_rate_limit.sql) | Separa o nome das duas funções de limite |
| [20260921131500_fix_policy_roles_public_to_authenticated.sql](supabase/migrations/20260921131500_fix_policy_roles_public_to_authenticated.sql) | Políticas de `public` para `authenticated` |
| [20261031120000_natus_registros.sql](supabase/migrations/20261031120000_natus_registros.sql) | `natus_registros`: investimentos, consórcios e família |
| [20261031150000_natus_pessoa_dono.sql](supabase/migrations/20261031150000_natus_pessoa_dono.sql) | Dono do lançamento e gatilho de validação |
| [20261031160000_natus_registros_mais_tipos.sql](supabase/migrations/20261031160000_natus_registros_mais_tipos.sql) | Tipos dívida, compra, garantia, seguro, documento |
| [20261114000000_baseline_rate_limits.sql](supabase/migrations/20261114000000_baseline_rate_limits.sql) | Registro do que só existia no banco (limites de inserção) |
| [20261114010000_lote_scorecard.sql](supabase/migrations/20261114010000_lote_scorecard.sql) | Limite de 1000/min, `natus_excluir_conta()` |
| [20261212120000_retencao_audit_log_12_meses.sql](supabase/migrations/20261212120000_retencao_audit_log_12_meses.sql) | Histórico guardado por 12 meses, limpeza diária no pg_cron |
| [20261212130000_force_rls_restantes.sql](supabase/migrations/20261212130000_force_rls_restantes.sql) | FORCE RLS em todas as tabelas `natus_*` |
| [20261212140000_revoke_anon_tabelas.sql](supabase/migrations/20261212140000_revoke_anon_tabelas.sql) | Sem acesso de `anon` (sem login) a nenhuma tabela `natus_*` |
| [20261212150000_limpeza_auth_rate_limit.sql](supabase/migrations/20261212150000_limpeza_auth_rate_limit.sql) | E-mails do limite de login apagados após 24 h, limpeza diária no pg_cron |
| [20261212160000_blindagem_auditoria.sql](supabase/migrations/20261212160000_blindagem_auditoria.sql) | Auditoria de 12/12: sem TRUNCATE para usuário, histórico só leitura, aporte só em meta própria, limite de login fixado no servidor, limite de inserção em registros e aportes |
| [20261212180000_teto_total_por_usuario.sql](supabase/migrations/20261212180000_teto_total_por_usuario.sql) | Teto total por usuário (200 contas, 500 metas, 5 mil aportes, 30 mil lançamentos) conferido por comando; histórico de alterações para de gravar no teto |

## Testes
| O quê | Onde |
| --- | --- |
| Unitários de regra (dinheiro, IRPF, extrato, categorias, limites, validação…) | [src/test/lib/](src/test/lib/) |
| Unitários de hooks (login, metas, lote de transações, histórico) | [src/test/hooks/](src/test/hooks/) |
| Unitários de componentes | [src/test/components/](src/test/components/) |
| Guarda deste índice | [src/test/indice.test.ts](src/test/indice.test.ts) |
| Guarda dos cabeçalhos de segurança de produção (CSP, moldura, isolamento) | [src/test/cabecalhos-seguranca.test.ts](src/test/cabecalhos-seguranca.test.ts) |
| Conferência da blindagem no banco (roda pelo conector, desfaz tudo no fim) | [supabase/tests/20261212160000_blindagem.sql](supabase/tests/20261212160000_blindagem.sql) |
| Conferência dos tetos no banco (roda pelo conector, desfaz tudo no fim; rodar fora do horário de uso) | [supabase/tests/20261212180000_teto_total.sql](supabase/tests/20261212180000_teto_total.sql) |
| Ponta a ponta: login, LGPD, offline, transação, fumaça | [e2e/](e2e/) |
| Configuração do Playwright | [playwright.config.ts](playwright.config.ts) |
