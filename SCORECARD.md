# SCORECARD — Natus

**Data:** 12/12/2026 · **Modo:** quick (desde o fechamento de 14/11, commits `716de79`..`4bfcdcb`) · **Branch:** `main`

## Nota geral: 7,9 — Sólido, gaps pontuais (=)

O banco e a LGPD subiram: FORCE RLS em todas as tabelas, `anon` sem acesso, retenção agendada, política fiel ao sistema, registro das operações e plano de incidente. A nota não sobe porque a reverificação achou um aviso falso de sucesso em Família, e duas vulnerabilidades novas apareceram nas dependências.

## Fechamento de ciclo (12/12/2026, lote 2)

Ajustes 2, 3 e 4 da fila aplicados e reverificados (`tsc` 0 · testes 356 → 366 · lint 0 erros / 41 avisos, igual · `npm audit` 15 → 7).

| Item | Antes | Agora | Evidência |
|---|---|---|---|
| `npm audit fix` | 1 crítica, 1 alta | 7 (6 moderadas, 1 alta) | A crítica `cross-spawn` saiu. A alta restante é `react-router` 6, só resolve na v7 |
| Aviso falso do acerto | Dizia "transferência criada" sem criar | Grava a transferência, pede a conta, esconde o botão no mês já acertado | `lib/acerto.ts`, `dialogs/AcertoDialog.tsx`, 6 testes, inclusive "acerto não muda a divisão" |
| "Configurar mesada" | Sem ação | Diálogo grava a mesada | `dialogs/ConfigureAllowanceDialog.tsx` |
| Insight "±8%" | Número fixo | Cálculo do mês (`situacaoDoOrcamento`, 4 testes); título da poupança deixa de afirmar meta atingida | `lib/painel.ts`, `OrcamentoFamiliar.tsx` |

| `react-router` 6 → 7.18.7 | 1 alta (redirecionamento aberto, ReDoS) | 0 alta; `npm audit` 5 moderadas, todas em ferramentas de build | `package.json`; nenhum arquivo de código mudou. Navegação, voltar e 404 conferidos no navegador local |

| Lint | 0 erros, 41 avisos | 0 erros, 0 avisos | `npx eslint .` sem saída; `tsc` 0; 365 testes; build ok |

**Não verificado:** as telas de Família e Orçamento não foram abertas no navegador. Exigem login, e o login real é só do Renato. Cobertura é por teste de regra, tipos e lint.
**Efeito colateral a conhecer:** o acerto grava uma transferência com um só campo de conta, então o saldo das contas não muda sozinho (o diálogo avisa isso).

## Dimensões

| # | Dimensão | Peso | 14/11 | Agora | Δ | Evidência |
|---|---|---|---|---|---|---|
| 1 | Stack & Arquitetura | 2 | 8,5 | 8,5 | = | Sem mudança de estrutura. Seguem 3 páginas acima de 500 linhas (`OrcamentoFamiliar.tsx` 569, `Aposentadoria.tsx` 530, `Movimentacoes.tsx` 519) |
| 2 | Segurança | 2 | 8,0 | 8,0 | = | Ganhos: FORCE RLS nas 8 `natus_*`, `anon` sem grant, e-mails do login apagados em 24 h, histórico em 12 meses; advisors do natus só acusam as 3 RPCs previstas. Perdas: `npm audit` passou a 1 alta (`react-router` 6.x, redirecionamento aberto, só resolve na v7) e 1 crítica (`cross-spawn`, só ferramenta de build); senha vazada segue desligada no Auth |
| 3 | Qualidade & Bugs | 2 | 8,0 | 7,5 → 8,0 (após o lote 2) | ▼ → = | `tsc` 0 · lint 0 erros / 41 avisos (igual). **Bug achado:** "Registrar acerto" mostra "Transferência criada entre contas" sem criar nada (`familia/components/DivisaoTab.tsx:114`). "Configurar mesada" sem ação (`MesadaTab.tsx:57`). Insight fixo "±8% do orçado" (`OrcamentoFamiliar.tsx:385`). `generateId` com `Math.random` sem uso (`lib/format.ts:44`) |
| 4 | Design & Conformidade | 1 | 8,0 | 8,0 | = | Fontes conferidas (sem banlist; "Inter" só como nome de banco em `contas/utils.ts:27`). Não reverificado por print: a única mudança visual foi tirar o fundo das janelas |
| 5 | Testes | 1 | 8,0 | 8,0 | = | 264 → 356, mas 92 são do guarda do índice (um por link). Testes de regra iguais. Falta e2e de gravação com login |
| 6 | Integrações | 1 | 6,5 | 6,5 | = | Sem mudança |
| 7 | DX & Manutenção | 1 | 8,5 | 9,0 | ▲ | `INDEX.md` com teste que reprova link quebrado, migration ou tela fora da lista; `supabase/README.md` com auditoria de RLS e funções em dia; `docs/lgpd/` |
| 8 | Produto & Negócio | 1 | 7,0 | 7,5 | ▲ | Pronto para usuário de fora do ponto de vista legal: política fiel, registro das operações (art. 37), plano de incidente (art. 48). Segue sem validação com uso real |

## Módulos

| Módulo | 14/11 | Agora | O que falta |
|---|---|---|---|
| Movimentações / Contas / Metas | 8,5 | 8,5 | e2e de gravação com login |
| Recorrentes | 8,0 | 8,0 | — |
| Auto-categorização | 8,0 | 8,0 | — |
| Importar Extrato | 8,0 | 8,0 | Nota de corretagem não vira posição em Investimentos |
| Orçamento Familiar | 7,0 | 7,0 | Insight fixo "Gastos consistentes ±8%" (`OrcamentoFamiliar.tsx:385`); 569 linhas |
| Aposentadoria | 7,5 | 7,5 | 530 linhas |
| Dívidas / Consórcios / Proteção | 8,0 | 8,0 | — |
| Família | 6,5 | 6,0 | Aviso falso de acerto registrado (`DivisaoTab.tsx:114`); mesada sem ação |
| Investimentos | 7,5 | 7,5 | Sem edição |
| IRPF / Minha Conta / Privacidade | 8,0 | 9,0 | — |
| Banco | 8,0 | 9,0 | Proteção de senha vazada (painel) |

## Top issues

| # | Gravidade | Problema | Onde | Correção |
|---|---|---|---|---|
| 1 | Alta | Aviso diz que criou a transferência e não cria nada | `src/pages/financeiro/familia/components/DivisaoTab.tsx:114` | Criar as duas transações de transferência, ou tirar o botão |
| 2 | Alta | `react-router` 6.x com redirecionamento aberto e ReDoS; correção só na v7 | `package.json:79` | Migrar para `react-router` 7 (modo biblioteca) |
| 3 | Média | Proteção contra senha vazada desligada | painel Supabase → Authentication | Ligar (vale para todos os apps do "rad") |
| 4 | Média | Insight com número inventado | `src/pages/financeiro/OrcamentoFamiliar.tsx:385` | Calcular a variação real ou remover o cartão |
| 5 | Média | "Configurar mesada" sem ação | `src/pages/financeiro/familia/components/MesadaTab.tsx:57` | Abrir o diálogo de mesada ou remover |
| 6 | Baixa | `cross-spawn` crítica, mas só em ferramenta de build | `eslint`, `lint-staged`, `workbox-build` | `npm audit fix` |
| 7 | Baixa | 41 avisos de lint; `generateId` morto | vários; `src/lib/format.ts:44` | Zerar e apagar |
| 8 | Baixa | 3 páginas acima de 500 linhas | `pages/financeiro` | Quebrar em pastas, como Dívidas |

## Próximos ajustes (ordem de execução)

| # | Ajuste | Onde | Esforço | Quem |
|---|---|---|---|---|
| 1 | Ligar proteção de senha vazada | painel Supabase → Authentication | 2 min | Renato (afeta todos os apps do banco) |
| 2 | `npm audit fix` (cross-spawn e as moderadas sem quebra) | `package-lock.json` | 15 min | Claude |
| 3 | Família: "Registrar acerto" gravar a transferência de verdade; "Configurar mesada" abrir diálogo | `DivisaoTab.tsx:114`, `MesadaTab.tsx:57` | 2 h | Claude |
| 4 | Orçamento: trocar o insight fixo por cálculo real | `OrcamentoFamiliar.tsx:385` | 1 h | Claude |
| 5 | Migrar para `react-router` 7 | `package.json`, `App.tsx`, imports | 2–3 h | Claude |
| 6 | Conferir DPAs do Supabase e da Vercel e o prazo dos logs de login; anotar no registro | painéis + `docs/lgpd/registro-operacoes.md` | 20 min | Renato |
| 7 | Testar com login real em produção (lançar, importar OFX, recorrente, exportar, excluir) | produção | 20 min | Renato |
| 8 | e2e de gravação com usuário de teste | `e2e/` | 3 h | Claude; Renato cria o usuário |
| 9 | Zerar os 41 avisos de lint e apagar `generateId` | vários | 1 h | Claude |
| 10 | Quebrar Orçamento, Aposentadoria e Movimentações | `pages/financeiro` | 3 h | Claude |
| 11 | Nota de corretagem alimentar Investimentos | `ImportarExtrato.tsx`, `investimentos/` | 1 dia | Renato decide o modelo |
| 12 | Open Finance (Pluggy) | novo módulo | 3–5 dias | Renato decide (custo por conexão) |

## Oportunidades API/MCP

- **Advisors do Supabase no CI**, filtrados por `natus_` — teria pego a senha vazada e as funções; o banco tem ~30 apps, então o filtro é obrigatório. 1 h.
- **Pluggy (Open Finance)** — elimina a importação manual. 3–5 dias.
- **Telegram** — orçamento estourado e recorrente a vencer. 1 dia.

## Insights

- O "Registrar acerto" estava descrito em 14/11 como "só mostra aviso". Na releitura, o aviso afirma que a transferência foi criada. Botão sem efeito que anuncia sucesso é pior que botão sem efeito: o scorecard deveria ler o texto do aviso, não só procurar `onClick`.
- As duas vulnerabilidades novas não vieram de mudança no natus: são avisos publicados depois. `npm audit` precisa rodar no CI, senão a nota de segurança envelhece sozinha.
- O cadastro compartilhado do banco "rad" é a raiz de dois problemas de LGPD (login que não se apaga, linhas criadas por outros apps). Só se resolve no nível do banco, não do natus.

## Histórico

| Data | Nota | Observação |
|---|---|---|
| 14/11/2026 | 6,0 | Primeira avaliação (commit `694a74d`) |
| 14/11/2026 | 7,9 | Fechamento do lote 1 |
| 12/12/2026 | 7,9 | Quick: banco e LGPD subiram; bug de aviso falso em Família e 2 vulnerabilidades novas seguram |
