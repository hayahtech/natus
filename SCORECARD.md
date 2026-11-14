# SCORECARD — Natus

**Data:** 14/11/2026 · **Modo:** fechar-ciclo (após o lote do primeiro scorecard) · **Branch:** `fix/scorecard-lote-1`

## Nota geral: 7,9 — Sólido, gaps pontuais (era 6,0)

Os oito problemas graves da primeira avaliação saíram. O que segura a nota abaixo de 9: nenhum fluxo de gravação foi exercitado com usuário logado de verdade, e ainda há botões sem ação em Família.

## Dimensões

| # | Dimensão | Peso | Antes | Agora | Δ | Evidência |
|---|---|---|---|---|---|---|
| 1 | Stack & Arquitetura | 2 | 7,5 | 8,5 | ▲ | Zustand removido (uma fonte de verdade); tipos em `src/types`; 4 páginas quebradas em pastas; código morto apagado. Restam 3 páginas acima de 500 linhas |
| 2 | Segurança | 2 | 6,5 | 8,0 | ▲ | `npm audit`: 37 → 15, zero alta/crítica. Exclusão por RPC transacional. `natus_rate_limits` sem acesso direto. Advisors conferidos: nada crítico em `natus_*`. Pendente: FORCE RLS em 4 tabelas, proteção de senha vazada desligada no Auth |
| 3 | Qualidade & Bugs | 2 | 5,0 | 8,0 | ▲ | `tsc` 0 · lint 0 erros / 41 avisos (eram 113) · 8 bugs fechados + 3 fachadas extras removidas |
| 4 | Design & Conformidade | 1 | 6,5 | 8,0 | ▲ | Cores cruas 117 → 0 nas páginas; contraste ≥ 4,5:1 em primária, erro e texto secundário nos dois modos; sem estouro e sem tabela em 375px; 404 e textos em português |
| 5 | Testes | 1 | 6,5 | 8,0 | ▲ | 214 → 264 testes. Novos: dinheiro, extrato OFX/CSV, gravação em lote, mensagens de erro, migração do aparelho. Falta e2e de gravação com login |
| 6 | Integrações | 1 | 4,0 | 6,5 | ▲ | Importação OFX/CSV real, com deduplicação e categorização. Sem conexão bancária automática |
| 7 | DX & Manutenção | 1 | 6,5 | 8,5 | ▲ | README, ARCHITECTURE, CHANGELOG, `supabase/README` e `CLAUDE.md` conforme o código; triggers do banco versionados; CI com caminhos certos |
| 8 | Produto & Negócio | 1 | 5,0 | 7,0 | ▲ | Recorrentes, regras, cenários e orçamento persistem; nada some ao trocar de aparelho. Falta validar com uso real |

## O que foi fechado

| # | Problema da primeira avaliação | Como ficou | Evidência |
|---|---|---|---|
| 1 | Purga automática de 5 anos | Removida; Privacidade reescrita | `AppLayout.tsx`, `lib/data-retention.ts` apagado |
| 2 | Recorrentes não gravavam | `useCreateTransacoesLote`; só marca gerada depois do banco confirmar | `test/hooks/useTransacoes-lote.test.tsx` |
| 3 | Auto-categorização não gravava | `useRecategorizarTransacoes` | idem |
| 4 | Importar Extrato era fachada | `lib/extrato.ts` (OFX + CSV), 26 testes | `test/lib/extrato.test.ts` |
| 5 | Exclusão de conta incompleta | RPC `natus_excluir_conta()` (7 tabelas, uma transação) | conferido no banco: ACL só `authenticated` |
| 6 | IRPF e backup liam a memória | Leem o banco; backup inclui `natus_registros` | `MinhaConta.tsx`, `IRPF.tsx` |
| 7 | Dinheiro em float | Centavos inteiros em todo o app | `lib/dinheiro.ts`, 33 testes; telas conferidas com valores conhecidos |
| 8 | Dados só no aparelho | Regras, cenários e orçamento em `natus_registros`, com migração | `useMigrarDoAparelho` |

Achados depois, no caminho, e também fechados: diálogo "Importar fatura" que gerava lançamentos aleatórios (Contas); áreas de upload que não enviavam nada (Proteção); lista fixa de contas de protótipo em Recorrentes; botão "Registrar aporte" que não abria no detalhe da meta; erro técnico do Postgres mostrado ao usuário.

## Módulos

| Módulo | Antes | Agora | O que ainda falta |
|---|---|---|---|
| Movimentações / Contas / Metas | 7,5 | 8,5 | e2e de gravação com login |
| Recorrentes | 3,0 | 8,0 | — |
| Auto-categorização | 3,0 | 8,0 | — |
| Importar Extrato | 2,0 | 8,0 | Nota de corretagem vira lançamento, não posição em Investimentos |
| Orçamento Familiar | 5,0 | 7,0 | Dois cartões de "insight" com texto fixo (`OrcamentoFamiliar.tsx`); página com 569 linhas |
| Aposentadoria | 5,0 | 7,5 | 530 linhas |
| Dívidas / Consórcios / Proteção | 6,5 | 8,0 | — |
| Família | 6,5 | 6,5 | "Registrar acerto" só mostra aviso; "Configurar mesada" sem ação |
| Investimentos | 6,5 | 7,5 | Sem edição de investimento, só criação |
| IRPF / Minha Conta | 4,0 | 8,0 | — |
| Banco | 6,5 | 8,0 | FORCE RLS nas 4 tabelas tipadas |

## Efeitos colaterais conferidos

- Regra recorrente antiga guardada no aparelho estava em reais: a migração converte para centavos (teste de regressão em `recorrentes.test.ts`). Pego no `/crivo`.
- Testes de store (3 arquivos) saíram junto com as stores; o total subiu mesmo assim.
- O pacote principal passou de 496 kB para 525 kB (zod 4). Não bloqueia.

## Próximos ajustes (ordem de execução)

| # | Ajuste | Onde | Esforço | Quem |
|---|---|---|---|---|
| 1 | Testar com login real: criar conta, lançar, importar um OFX do seu banco, gerar recorrente, exportar backup | produção | 20 min | Renato (só você tem a senha) |
| 2 | Ligar proteção de senha vazada no Auth do Supabase | painel Supabase → Auth | 2 min | Renato (configuração compartilhada com os outros apps) |
| 3 | `FORCE ROW LEVEL SECURITY` em contas, transações, metas e aportes + revogar EXECUTE das 2 funções de trigger | nova migration | 30 min | Claude, com confirmação (DDL em produção) |
| 4 | Família: "Registrar acerto" criar a transferência; "Configurar mesada" abrir diálogo | `familia/components/DivisaoTab.tsx`, `MesadaTab.tsx` | 2 h | Claude |
| 5 | Orçamento: trocar os dois insights fixos por cálculo real ou remover | `OrcamentoFamiliar.tsx` | 1 h | Claude |
| 6 | e2e de gravação com usuário de teste (login, lançamento, importação) | `e2e/` + usuário de teste no banco | 3 h | Claude; Renato cria o usuário |
| 7 | Zerar os 41 avisos de lint e ligar `noUnusedLocals` | vários | 1 h | Claude |
| 8 | Quebrar Orçamento, Aposentadoria e Movimentações (500+ linhas) | `pages/financeiro` | 3 h | Claude |
| 9 | Nota de corretagem alimentar Investimentos, não só Movimentações | `ImportarExtrato.tsx`, `investimentos/` | 1 dia | Renato decide o modelo |
| 10 | Open Finance (Pluggy) no lugar do arquivo | novo módulo | 3–5 dias | Renato decide (custo por conexão) |

## Oportunidades API/MCP

- **Pluggy (Open Finance)** — conector já disponível; elimina a importação manual. 3–5 dias.
- **Telegram** — alerta de orçamento estourado e de recorrente a vencer. 1 dia.
- **Advisors do Supabase no CI** — pendência antiga do `supabase/README.md`. 1 h.

## Insights

- Três das fachadas só apareceram na segunda leitura. Em projeto que veio de protótipo, procurar `Math.random`, `setInterval` e botão sem `onClick` deveria ser passo fixo da auditoria.
- A conversão para centavos custou pouco porque a produção ainda não tinha lançamento. Esse tipo de mudança de base fica caro depois do primeiro usuário.
- O limite de 30 inserções por minuto no trigger teria quebrado a importação no primeiro extrato real, e não estava em nenhum arquivo do repositório.

## Histórico

| Data | Nota | Observação |
|---|---|---|
| 14/11/2026 | 6,0 | Primeira avaliação (commit `694a74d`) |
| 14/11/2026 | 7,9 | Fechamento do lote 1 |
