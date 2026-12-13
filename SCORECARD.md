# SCORECARD — Natus

**Data:** 12/12/2026 · **Modo:** quick + fechamento de ciclo (desde `e8b5529`, o último scorecard; commits PR #28 a #30) · **Branch:** `main` em `a951ca4`

## Nota geral: 8,1 — Sólido, gaps pontuais (▲ de 8,0)

Os dois PRs do dia (blindagem da auditoria e teto total por usuário) fecharam as brechas que dava para fechar sem mudar de plano. Segurança e testes sobem; o resto fica igual. O que segura a nota agora não é código: é o plano Free do Supabase (sem proteção de senha vazada), a falta de uso real e a ausência de integração bancária.

**Observação sobre a nota anterior:** o scorecard publicado dizia 7,9, mas a tabela dele, depois do lote 2, somava 8,0. A comparação abaixo é com 8,0.

## Fechamento de ciclo (12/12/2026, lotes 3 e 4)

Reverificado só o que foi mexido: PR #29 (blindagem, no ar) e PR #30 (teto total, aplicado no banco, sem deploy porque `src/` não mudou).

| Item | Antes | Agora | Evidência |
|---|---|---|---|
| CSP com host exato do Supabase | `*.supabase.co` | host exato; curinga reprovado por teste | `vercel.json`, `src/test/cabecalhos-seguranca.test.ts`; conferido no ar |
| `security.txt`, `robots.txt`, cabeçalhos | ausentes ou parciais | no ar, 200 | conferido em https://natus-lime.vercel.app |
| CSV com injeção de fórmula | linha montada à mão | `escapeCSV` em toda exportação | `src/lib/export.ts`, `src/test/lib/export.test.ts` |
| Permissões no banco | `TRUNCATE`, `TRIGGER`, `REFERENCES` abertos; histórico gravável; aporte em meta alheia | revogados; histórico só leitura; aporte só em meta própria | migration `20261212160000`, teste do banco 19 de 19 |
| Limite de login | só no navegador | também no servidor | `natus_check_auth_rate_limit` |
| Cadastro e link mágico | abertos no login compartilhado | removidos | `src/pages/Auth*` |
| Teto total por usuário | só limite por minuto (1000 lançamentos/min ≈ 1,4 milhão/dia) | 200 contas, 500 metas, 5 mil aportes, 30 mil lançamentos; histórico para de gravar no teto | migration `20261212180000`, teste do banco 21 de 21 |
| Custo do teto | — | 1000 lançamentos de uma vez: 350 ms (antes 275 ms); 2 versões descartadas por custo (4,7 s e 2 s) | medido no "rad", cabeçalho da migration |
| `npm audit` | 5 moderadas | **0 em produção**; 5 moderadas só em ferramentas de build (`glob`, `postcss-selector-parser`) | `npm audit --omit=dev` |
| Lint, tipos, testes | 0 / 0 / 366 | 0 erros e 0 avisos / `tsc` 0 / **378** (29 arquivos) | rodados agora; CI do PR verde (build e e2e) |

**Efeitos colaterais:** nenhum no app (`src/` igual ao deploy `natus-bb292taxf`). No banco: quem chegar a 30 mil lançamentos precisa exportar e apagar antes de lançar; o histórico deixa de gravar no teto (falha aberta, de propósito). O banco ficou em 322 MB depois dos testes (315 MB antes): é espaço de linhas desfeitas, o autovacuum recupera.

**Não verificado:** as telas de Família e Orçamento seguem sem abertura no navegador (login real é só do Renato); o teste do banco não roda no CI, só pelo conector.

## Dimensões

| # | Dimensão | Peso | Antes | Agora | Δ | Evidência |
|---|---|---|---|---|---|---|
| 1 | Stack & Arquitetura | 2 | 8,5 | 8,5 | = | Sem mudança de estrutura. 3 páginas acima de 500 linhas: `OrcamentoFamiliar.tsx` 584, `Aposentadoria.tsx` 533, `Movimentacoes.tsx` 519 (`ui/sidebar.tsx` 635 é do shadcn) |
| 2 | Segurança | 2 | 8,0 | **8,5** | ▲ | Tabela acima. Advisors do Supabase só acusam as 3 RPCs previstas e `natus_auth_rate_limit` sem política (intencional, só a função lê). Zero segredo no código, `.env` ignorado. Não passa de 8,5: proteção de senha vazada impossível no plano Free; sessão no `localStorage`; `style-src 'unsafe-inline'`; limite de login do app é só cortesia (quem barra é o do Auth); `npm audit` ainda fora do CI |
| 3 | Qualidade & Bugs | 2 | 8,0 | 8,0 | = | `tsc` 0, lint 0/0, 0 `console.log`, 0 `catch` vazio, 0 TODO real (o grep casa "METODOS"). `Math.random` só em esqueleto de tela e id de arquivo importado, nada de segurança |
| 4 | Design & Conformidade | 1 | 8,0 | 8,0 | = | Grep de fontes proibidas vazio. Sem print nesta rodada: nenhuma mudança visual desde o último |
| 5 | Testes | 1 | 8,0 | **8,5** | ▲ | 366 → 378; dois scripts de banco versionados que desfazem tudo (19 + 21 checagens: permissões, RLS, teto no limite exato, histórico cheio). Falta: e2e de gravação com login e rodar os scripts do banco no CI |
| 6 | Integrações | 1 | 6,5 | 6,5 | = | Sem mudança |
| 7 | DX & Manutenção | 1 | 9,0 | 9,0 | = | `INDEX.md` guardado por teste; `CLAUDE.md` ganhou regras de segurança e greps do crivo; migrations 19, todas versionadas |
| 8 | Produto & Negócio | 1 | 7,5 | 7,5 | = | Banco compartilhado agora protegido contra encher; segue sem validação com uso real |

**Cálculo:** (8,5×2 + 8,5×2 + 8,0×2 + 8,0 + 8,5 + 6,5 + 9,0 + 7,5) ÷ 11 = 89,5 ÷ 11 = **8,1**.

## Módulos

| Módulo | Antes | Agora | O que falta |
|---|---|---|---|
| Movimentações / Contas / Metas | 8,5 | 9,0 | Teto e histórico protegidos; falta e2e de gravação com login |
| Recorrentes | 8,0 | 8,0 | — |
| Auto-categorização | 8,0 | 8,0 | — |
| Importar Extrato | 8,0 | 8,0 | Nota de corretagem não vira posição em Investimentos |
| Orçamento Familiar | 7,0 | 7,5 | Insight agora é cálculo real; 584 linhas (`OrcamentoFamiliar.tsx`) |
| Aposentadoria | 7,5 | 7,5 | 533 linhas |
| Dívidas / Consórcios / Proteção | 8,0 | 8,0 | — |
| Família | 6,0 | 7,5 | Acerto e mesada gravam de verdade; o acerto não mexe no saldo das contas (o diálogo avisa) |
| Investimentos | 7,5 | 7,5 | Sem edição |
| IRPF / Minha Conta / Privacidade | 9,0 | 9,0 | — |
| Banco | 9,0 | 9,0 | Proteção de senha vazada: impossível no plano Free |

## Top issues

| # | Gravidade | Problema | Onde | Correção |
|---|---|---|---|---|
| 1 | Média | Proteção contra senha vazada desligada (plano Free) | painel Supabase → Auth | Aceito; compensa com o limite de tentativas do Auth, que o Renato ainda não conferiu |
| 2 | Média | `npm audit` não roda no CI: a nota de segurança envelhece sozinha | `.github/workflows/ci.yml` | Passo `npm audit --omit=dev --audit-level=high`; exige `gh auth refresh -s workflow` |
| 3 | Média | Scripts de banco não rodam no CI; teto e permissões só se provam à mão | `supabase/tests/` | Rodar contra um banco de teste (hoje não existe) |
| 4 | Média | Registros até 16 KB × 5 mil por usuário; a auditoria copia o JSON | `natus_registros` | O teto de 64 MiB do histórico limita; reduzir o tamanho por item se crescer |
| 5 | Baixa | Sessão no `localStorage` e `style-src 'unsafe-inline'` | `vercel.json`, cliente Supabase | Risco residual conhecido; só muda com mudança de arquitetura do login |
| 6 | Baixa | UPDATE/DELETE sem limite de taxa (cobertos só pelo teto do histórico) | gatilhos | Laço de UPDATE ainda gasta CPU, não enche disco |
| 7 | Baixa | 3 páginas acima de 500 linhas | `pages/financeiro` | Quebrar em pastas, como Dívidas |
| 8 | Baixa | 5 moderadas em ferramenta de build | `glob`, `postcss-selector-parser` | `npm audit fix`; não chega à produção |

## Quick wins (≤ 1 h)

- Conferir o limite de tentativas de login (Auth → Rate Limits) e anotar o valor em `docs/lgpd/` — 5 min, Renato.
- `npm audit fix` para as 5 moderadas de build — 15 min, Claude.
- Rodar o `vacuum` das tabelas de teste só se o banco passar de 340 MB — Claude.

## Próximos ajustes (ordem de execução)

| # | Ajuste | Onde | Esforço | Quem |
|---|---|---|---|---|
| 1 | Conferir o limite de tentativas de login no Auth | painel Supabase → Auth → Rate Limits | 5 min | Renato |
| 2 | `gh auth refresh -s workflow`, depois passo de `npm audit` no CI | `.github/workflows/ci.yml` | 5 min + 10 min | Renato roda o comando; Claude edita |
| 3 | Testar com login real em produção (lançar, importar OFX, recorrente, exportar, excluir) e abrir Família e Orçamento | produção | 20 min | Renato |
| 4 | Conferir DPAs do Supabase e da Vercel e o prazo dos logs de login; anotar no registro | painéis + `docs/lgpd/registro-operacoes.md` | 20 min | Renato |
| 5 | `npm audit fix` das 5 moderadas de build | `package-lock.json` | 15 min | Claude |
| 6 | e2e de gravação com usuário de teste (cobre o teto na tela: mensagem de limite) | `e2e/` | 3 h | Claude; Renato cria o usuário |
| 7 | Rodar os scripts de banco no CI contra um banco de teste | `supabase/tests/`, `.github/workflows/` | 3 h | Claude; Renato decide onde fica o banco de teste |
| 8 | Quebrar Orçamento, Aposentadoria e Movimentações | `pages/financeiro` | 3 h | Claude |
| 9 | Nota de corretagem alimentar Investimentos | `ImportarExtrato.tsx`, `investimentos/` | 1 dia | Renato decide o modelo |
| 10 | Open Finance (Pluggy) | novo módulo | 3–5 dias | Renato decide (custo por conexão) |

## Oportunidades API/MCP

- **Advisors do Supabase no CI**, filtrados por `natus_` — o banco tem ~30 apps, então o filtro é obrigatório. 1 h.
- **Telegram** — o vigia do banco já avisa por lá; o Natus poderia mandar orçamento estourado e recorrente a vencer. 1 dia.
- **Pluggy (Open Finance)** — elimina a importação manual. 3–5 dias.

## Insights

- Limite por minuto não é limite: o mesmo erro aparece em qualquer tabela que só tem taxa. A regra virou texto no `CLAUDE.md` (tabela nova de dado do usuário nasce com teto total) e na lista de greps do crivo.
- A primeira versão do teto custaria 17 vezes mais por inserção e só apareceu medindo no banco real. Gatilho que roda por linha e conta linhas cresce com o tamanho do usuário; por comando, ou em cache por transação, não.
- O plano Free do "rad" é o teto de tudo: 500 MB para ~30 apps. Quem decide subir de plano é o Renato; até lá, todo app novo no banco precisa de teto próprio, e o vigia `neshar` é a rede de proteção.
- Teste que desfaz tudo (`raise exception` no fim) é a forma segura de provar RLS e gatilho em banco de produção compartilhado. Vale como padrão para os outros projetos do "rad".

## Histórico

| Data | Nota | Observação |
|---|---|---|
| 14/11/2026 | 6,0 | Primeira avaliação (commit `694a74d`) |
| 14/11/2026 | 7,9 | Fechamento do lote 1 |
| 12/12/2026 | 7,9 | Quick: banco e LGPD subiram; aviso falso em Família e 2 vulnerabilidades seguram |
| 12/12/2026 | 8,0 | Lote 2: Família, Orçamento, `react-router` 7, lint zerado (tabela somava 8,0; o título não foi atualizado) |
| 12/12/2026 | 8,1 | Lotes 3 e 4: blindagem da auditoria e teto total por usuário, ambos no banco e no ar |
