# SCORECARD — Natus

**Data:** 14/11/2026 · **Modo:** full (primeira avaliação, sem baseline) · **Commit avaliado:** `694a74d`

## Nota geral: 6,0 — Produção early-stage (no limite inferior)

A base é séria (tipos verdes, 214 testes, CSP, RLS), mas quatro fluxos que o menu vende não fazem o que prometem e um deles apaga dado do usuário sozinho.

## Dimensões

| # | Dimensão | Peso | Nota | Evidência |
|---|---|---|---|---|
| 1 | Stack & Arquitetura | 2 | 7,5 | Forma 1 correta. Duas fontes de verdade (TanStack Query + Zustand espelhado por `useEffect`); 3 módulos só em `localStorage`; código morto (`useOfflineSync`, `useAlertasOrcamento`, `useSaldoMes`, `DataTable`, `PersonalOnlyPage`) |
| 2 | Segurança | 2 | 6,5 | CSP/HSTS no `vercel.json`, RLS + FORCE em todas as `natus_*`. Contra: `npm audit` = 37 vulnerabilidades (3 críticas, 11 altas); exclusão de conta deixa dados no banco; 3 triggers + 1 tabela sem migration. Advisors do Supabase: **N/V** |
| 3 | Qualidade & Bugs | 2 | 5,0 | `tsc` 0 erros, lint 0 erros / 113 avisos. 8 bugs funcionais (lista abaixo) |
| 4 | Design & Conformidade | 1 | 6,5 | Fontes corretas e self-hosted, sem estouro horizontal em 375px nas 24 rotas. Contra: manifesto PWA com `#6366f1` e `#ffffff`, 117 cores cruas do Tailwind, contraste abaixo de 4,5:1 em primária/erro, 404 em inglês |
| 5 | Testes | 1 | 6,5 | 25 arquivos / 214 testes verdes + 5 specs e2e. Nenhum cobre os fluxos quebrados; dinheiro é `number` (float) em todo o app |
| 6 | Integrações | 1 | 4,0 | Importação de extrato é simulação; nenhuma integração bancária real |
| 7 | DX & Manutenção | 1 | 6,5 | CI, husky, `.env.example`, README do banco honesto. Contra: CI sobe artefato de `natus/coverage` (caminho errado), README/ARCHITECTURE de maio, sem `SCORECARD` anterior |
| 8 | Produto & Negócio | 1 | 5,0 | No ar com login, mas recorrentes, auto-categorização, importação e cenários de aposentadoria não persistem |

## Módulos

| Módulo | Nota | Principal problema |
|---|---|---|
| Movimentações / Contas / Metas | 7,5 | Valor em float; tabela densa no celular |
| Dashboard | 7,0 | Depende de regras em `localStorage` |
| Recorrentes | 3,0 | `Recorrentes.tsx:128` grava só na memória e marca como gerado |
| Auto-categorização | 3,0 | `useRegrasCategoria.ts:70` idem |
| Importar Extrato | 2,0 | `ImportarExtrato.tsx:87-104` sorteia a contagem; botões sem ação (`:372-375`) |
| Orçamento Familiar | 5,0 | Orçamento não é salvo; dica fixa "Restaurantes" (`:353`) |
| Aposentadoria | 5,0 | Cenários salvos somem ao recarregar (`:139`) |
| Dívidas / Consórcios / Investimentos / Família / Proteção | 6,5 | Persistem (jsonb), mas valor via `parseFloat` e sem validação zod |
| Relatório IRPF | 4,0 | `IRPF.tsx:28` lê a store, vazia em acesso direto |
| Minha Conta / LGPD | 4,0 | Backup e exclusão incompletos (`MinhaConta.tsx:35`, `:85-91`) |
| Login / Privacidade / 404 | 6,5 | 404 em inglês; textos sem acento |
| Banco (`supabase/`) | 6,5 | Migrations divergem do banco real |

## Top issues

1. **Purga automática apaga transações com mais de 5 anos, sem perguntar** — `AppLayout.tsx:47-55` + `data-retention.ts:28-57`. Roda a cada login. Importar histórico antigo = perda no login seguinte. Correção: remover a purga automática (dado é do próprio titular; LGPD não obriga) ou trocar por aviso com confirmação.
2. **Recorrentes não gravam no banco** — `Recorrentes.tsx:128` usa `addTransacao` da store e depois `marcarGerada`; recarregou, sumiu, e a regra não gera de novo. Correção: usar `useCreateTransacao` e só marcar depois do sucesso.
3. **Auto-categorização não grava no banco** — `useRegrasCategoria.ts:70`. Correção: `useUpdateTransacao`.
4. **Importar Extrato é fachada** — `ImportarExtrato.tsx:87-104` (número aleatório de linhas), `:372-375` (botões sem `onClick`), e é o item em destaque do menu. Correção: implementar OFX/CSV de verdade ou tirar do menu até existir.
5. **Exclusão de conta incompleta (LGPD)** — `MinhaConta.tsx:85-91` não apaga `natus_registros`, `natus_audit_log` nem o usuário de `auth.users`; resultados dos `delete` não são conferidos e a tela diz "excluídos com sucesso". Correção: RPC `natus_excluir_conta()` no banco.
6. **IRPF e backup leem a store, não o banco** — `IRPF.tsx:28`, `MinhaConta.tsx:24-35`. Aberto direto pela URL mostra zero / exporta vazio; com filtro ativo em outra tela, calcula sobre o subconjunto (`useTransacoes.ts:40-42`). Backup "completo" ignora registros, recorrentes e regras.
7. **Dinheiro em float** — `Transacao.valor: number`, 25 `parseFloat` em formulários (ex.: `Contas.tsx:428`, `MetasFinanceiras.tsx:129`). Viola a regra de centavos inteiros.
8. **37 vulnerabilidades em dependências** — `ws`, `zod`, `form-data`, `postcss`, `nanoid` entre as altas/críticas.

## Quick wins (≤ 1h cada)

- `vite.config.ts:49-50`: `theme_color #6366f1` e `background_color #ffffff` → cores do Linho; alinhar com `index.html:9`.
- `NotFound.tsx:15-17`: traduzir, usar `<Link>`, remover o "0.0M".
- `AppLayout.tsx:15-34`: faltam `/recorrentes`, `/regras-categoria`, `/relatorios/irpf`; pais com `href="#"`; `BreadcrumbLink href="/"` recarrega a página.
- `AppLayout.tsx:53`, `MinhaConta.tsx:111`, cabeçalho de Minha Conta, `Privacidade.tsx:170`: textos sem acento; data em ISO na Privacidade.
- `Movimentacoes.tsx:180` (e Família/Orçamento): `capitalize` gera "Novembro De 2026".
- `ci.yml`: caminho `natus/coverage` e `natus/playwright-report` → sem o prefixo.
- `npm audit fix` (sem `--force`).
- Apagar código morto: `useOfflineSync.ts`, `useAlertasOrcamento.ts`, `useSaldoMes`, `DataTable.tsx`, `PersonalOnlyPage.tsx`, `dev-dist/`.
- `rate-limiter.ts:30`: mensagem em inglês; `api:write` 20/min trava lote de recorrentes/importação.
- `tsconfig.app.json`: ligar `noUnusedLocals` e zerar os 113 avisos.

## Próximos ajustes (ordem de execução)

| # | Ajuste | Onde | Esforço | Quem |
|---|---|---|---|---|
| 1 | Desligar a purga automática de 5 anos | `AppLayout.tsx:47-55` | 20 min | Claude (decisão do Renato: remover ou pedir confirmação) |
| 2 | `npm audit fix` + avaliar `zod` 4 | `package.json` | 30 min–2 h | Claude |
| 3 | Recorrentes e auto-categorização gravando no banco, com teste | `Recorrentes.tsx:128`, `useRegrasCategoria.ts:70` | 2 h | Claude |
| 4 | IRPF, backup e exclusão lendo/apagando no banco; RPC `natus_excluir_conta` | `IRPF.tsx:28`, `MinhaConta.tsx` | 3 h | Claude (DDL com confirmação) |
| 5 | Importar Extrato: implementar OFX/CSV ou esconder | `ImportarExtrato.tsx` | 15 min esconder / 1–2 dias fazer | Renato decide |
| 6 | Migration para os 3 triggers e `natus_rate_limits` que só existem no banco | `supabase/migrations/` | 1 h | Claude (só leitura do banco + arquivo) |
| 7 | Recorrentes, regras e cenários de aposentadoria/orçamento para `natus_registros` | hooks + migration de tipos | 3 h | Claude |
| 8 | Quick wins de texto, 404, breadcrumb, manifesto, CI | vários | 2 h | Claude |
| 9 | Contraste (primária 4,07, erro 3,76 no Linho; 3,42 e 3,06 no Grafite) e 117 cores cruas → tokens | `index.css`, páginas | 3 h | Claude |
| 10 | Dinheiro em centavos inteiros (núcleo + formulários + mappers) | `stores`, `api/mappers.ts`, páginas | 1–2 dias | Renato autoriza (mexe em tudo) |
| 11 | Quebrar páginas de 500–750 linhas; tabelas em cartão no celular; título por página | `pages/financeiro/*` | 1–2 dias | Claude |
| 12 | Uma fonte de verdade: tirar o espelho Zustand dos dados de servidor | `stores/`, hooks | 1 dia | Claude |

## Oportunidades API/MCP

- **Pluggy (Open Finance)** — MCP já disponível; substitui a importação manual por conexão bancária. Esforço: 3–5 dias. Custo por conexão: avaliar.
- **Advisors do Supabase** — rodar agora e no CI (pendência escrita em `supabase/README.md`). 30 min.
- **Telegram** — alerta de orçamento estourado e conta a vencer (a tela de notificações já existe, só local). 1 dia.

## Insights

- Padrão repetido: tela pronta antes do dado. O visual foi polido em outubro; quatro telas ainda são casca.
- Zustand espelhando TanStack Query é a origem de três dos oito bugs.
- Regras de produto guardadas em `localStorage` criptografado dão sensação de segurança e nenhuma de durabilidade: trocar de aparelho zera tudo.
- A leitura literal da LGPD (purgar em 5 anos) produziu o maior risco de perda de dado do app.
