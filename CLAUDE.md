# CLAUDE.md — Natus

Regras gerais do Natus estão na linha `natus/` do `on/CLAUDE.md` (workspace). Aqui fica só o que é específico do projeto.

**Onde está cada coisa: [INDEX.md](INDEX.md).** Tela, migration, teste ou documento novo entra lá no mesmo commit; `src/test/indice.test.ts` reprova link quebrado, migration ou tela fora da lista.

## Tipografia (padrão definido pelo Renato em 31/10/2026)

| Papel | Fonte | Pesos | Onde no código |
|---|---|---|---|
| Interface e corpo | **Switzer** | 400 / 500 / 600 | `font-sans` (padrão do `body`) |
| Display e títulos | **Bricolage Grotesque** | 500 / 600 | `font-display`, `h1`–`h3`, `.text-display-*` |
| Relatórios e extratos | **Newsreader** | 400 / 500 | `font-serif`, classe `.font-relatorio` no contêiner da página |
| Números e identificadores | **IBM Plex Mono** | 400 / 500 | `font-mono`, `.font-mono-numbers`, `.text-number-*`, `td.text-right` |

- ⛔ **Fontes sempre self-hosted.** A CSP do `vercel.json` só aceita `font-src 'self'` — Google Fonts/Fontshare por CDN não carregam em produção (foi assim que a Niramit antiga ficou anos sem aparecer no ar). Switzer mora em `public/fonts/` e é declarada no `src/index.css`; as outras três vêm do `@fontsource` importado em `src/main.tsx`.
- `font-bold`/`extrabold`/`black` estão mapeados para **600** no `tailwind.config.ts` (nenhuma das quatro fontes passa disso no padrão). Dentro de `.font-relatorio`, negrito de texto cai para 500.
- Página nova de relatório ou extrato: pôr `font-relatorio` no contêiner raiz. Controles (botão, campo, select) continuam em Switzer automaticamente.
- Valor monetário fora de tabela: usar `.font-mono-numbers` ou `font-mono tabular-nums`.

## Modos e superfícies (31/10/2026)

- Dois modos: **Linho** (claro, `:root`) e **Grafite** (classe `.dark`: pedra quente em tom médio-baixo, texto escuro). Nunca modo escuro. O `prefers-color-scheme: dark` abre no Grafite. Troca pelo logo da sidebar.
- A sidebar usa a mesma família de cor do modo (`--sidebar-background`). Os componentes `SidebarHeader`/`SidebarContent`/`SidebarFooter` não podem pintar fundo próprio.
- ⛔ **Nada de borda/faixa lateral colorida em card.** Cor semântica = luz tingida no canto (`--tone` em `.neon-card-*`, `--k*` em `.kpi-*`).
- Efeitos centralizados no `src/index.css`: holofote que segue o cursor (`src/lib/holofote.ts` → `--mx/--my`), sombra tingida em 3 camadas, grão global, hero com malha de cor (`.hero-surface`, matizes em `HeroCard.tsx`), botão com relevo (`.btn-relevo`). `prefers-reduced-motion` desliga o movimento.

## Dados e dinheiro (14/11/2026)

- ⛔ **Dinheiro é inteiro em centavos** na memória, nos cálculos e no JSON de `natus_registros`. O banco guarda reais em `numeric(14,2)` e a conversão acontece **só** em `src/api/mappers.ts`. Campo de formulário lê com `lerCentavosOuZero`, tela mostra com `fmt(centavos)` — `src/lib/dinheiro.ts`. `parseFloat`/`toFixed` em valor monetário é regressão.
- ⛔ **Sem store de dados.** O Zustand foi removido: ele espelhava o TanStack Query e gerou relatório zerado, backup vazio e lançamento que não gravava. Dado de servidor só por `useTransacoes`/`useContas`/`useMetas`/`useRegistros`; mutation invalida a consulta, não mexe em cópia local.
- ⛔ **Nada do usuário em `localStorage`**, só preferência do aparelho (tema, filtro de pessoa, checklist, notificações). Recorrentes e regras de categoria já migraram para `natus_registros`; o código que lê a cópia antiga do aparelho (`carregarRegrasDoAparelho`) é a rede de proteção de quem tinha regra salva, não sobra.
- ⛔ **Sem purga automática.** A rotina que apagava transações com mais de 5 anos a cada login foi removida — o histórico serve ao IRPF.
- **Exclusão de dados** é a RPC `natus_excluir_conta()`; ela não apaga `auth.users` de propósito (login compartilhado com os outros apps do banco). A Política de Privacidade diz isso e manda o pedido de apagar o login para `contato@hayahtech.com.br` — se a exclusão mudar, a política muda junto.
- **Histórico de alterações (`natus_audit_log`) tem retenção de 12 meses** (12/12/2026): `natus_purgar_audit_log()` roda todo dia às 03:17 UTC no pg_cron (`natus-purgar-audit-log`). Isso não contradiz o "sem purga" acima: as transações ficam; só o registro de quem mudou o quê é que expira. O prazo é o que a política promete — mudar um exige mudar o outro.
- **Importar Extrato** lê OFX e CSV no navegador (`src/lib/extrato.ts`). PDF e Excel não são lidos — não voltar a anunciar formato que não existe.
- O trigger do banco aceita 1000 lançamentos por minuto por usuário; gravação em lote usa `useCreateTransacoesLote`.

## Segurança (auditoria de 12/12/2026)

- ⛔ **`connect-src` da CSP tem o host exato do Supabase** (`vercel.json`), nunca `*.supabase.co`: com curinga, um script injetado manda os dados para um projeto do atacante. Se `VITE_SUPABASE_URL` mudar, o host do `vercel.json` muda no mesmo commit. `src/test/cabecalhos-seguranca.test.ts` reprova curinga.
- ⛔ **Tabela nova `natus_*` com dado do usuário nasce com teto total por usuário**: gatilho `after insert for each statement execute function natus_teto_total('<máximo>', '<nome>')` e a tabela entra em `natus_teto_excedido` (consulta FIXA; `format()`/`execute` por linha custou 17x). Limite por minuto não é teto: o banco "rad" é compartilhado e o plano Free tem 500 MB. Nunca conferir teto por linha com contagem (cresce com o tamanho do usuário): por comando, ou em cache por transação. Tabela nova auditada reusa `natus_audit_trigger`, que já para de gravar no teto sem derrubar a operação. Conferência: `supabase/tests/20261212180000_teto_total.sql`.
- ⛔ **Tabela nova `natus_*` nasce com `revoke truncate, trigger, references ... from authenticated`** (além do `revoke all ... from anon`). TRUNCATE ignora RLS, e o Supabase dá os três por padrão.
- **Sem cadastro e sem link mágico.** O login é compartilhado com os outros apps do "rad"; `signInWithOtp` criaria conta e mandaria o link para a URL padrão do projeto, que não é a do Natus. Voltar com isso exige `shouldCreateUser: false` e `emailRedirectTo`.
- O limite de login do app (`natus_check_auth_rate_limit`) é cortesia: quem barra força bruta é o limite do próprio Auth do Supabase (painel).
- Planilha exportada passa por `escapeCSV` (`src/lib/export.ts`): CSV novo não monta linha à mão com texto do usuário.
- Mudança de permissão no banco: rodar `supabase/tests/20261212160000_blindagem.sql` pelo conector antes e depois.

## Crivo

| Invariante | Grep |
| --- | --- |
| CSP sem curinga no Supabase | `grep -n "\*\.supabase\.co" vercel.json` (deve vir vazio) |
| CSV montado à mão com campo de texto | `grep -rn 'join(",")\|join(";")' src --include=*.ts --include=*.tsx` (só em `lib/export.ts` e em linhas só de número) |
