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
