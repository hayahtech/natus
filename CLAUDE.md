# CLAUDE.md — Natus

Regras gerais do Natus estão na linha `natus/` do `on/CLAUDE.md` (workspace). Aqui fica só o que é específico do projeto.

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
