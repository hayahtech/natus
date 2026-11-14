# Arquitetura — Natus

Reescrito em 14/11/2026. A versão anterior descrevia Zustand, fila offline e uma camada `api/` de CRUD que não existem mais.

## Visão geral

```mermaid
flowchart LR
    U[Navegador / PWA] -->|HTTPS + JWT| SB[Supabase]
    subgraph App[React SPA na Vercel]
      P[Páginas] --> H[Hooks de dados<br/>TanStack Query]
      H --> M[api/mappers.ts<br/>reais ↔ centavos]
      P --> L[lib/ — cálculo puro]
    end
    U --- App
    M --> SB
    subgraph SB[Supabase 'rad' — compartilhado]
      A[Auth] --- R[RLS por auth.uid]
      R --- T[(natus_*)]
      T --> G[Triggers: auditoria, rate limit, user_id]
    end
```

Não há servidor próprio: o navegador fala direto com o Supabase, e quem protege os dados é a RLS, não o código do app.

## Camadas

| Camada | Onde | Regra |
|---|---|---|
| Páginas | `src/pages` | Leem com hooks, calculam com `lib/`, nunca chamam o Supabase direto (exceção: `MinhaConta` chama a RPC de exclusão) |
| Hooks de dados | `src/hooks` | Um `useQuery` por entidade + mutations que só invalidam a consulta. Sem cópia local do resultado |
| Fronteira com o banco | `src/api/mappers.ts` | Único lugar que converte nome de coluna e unidade monetária |
| Cálculo | `src/lib` | Funções puras, sem React nem rede, cobertas por teste |
| Banco | `supabase/migrations` | Toda mudança de schema vira arquivo; ver `supabase/README.md` |

## Fluxo de uma gravação

1. A tela chama a mutation (`useCreateTransacao`, `criar` de `useRegistros`…).
2. A mutation confere o rate limit do cliente (só para dar resposta rápida) e envia ao Supabase.
3. O banco aplica RLS, o trigger de rate limit preenche `user_id`, o trigger de auditoria grava em `natus_audit_log`.
4. No sucesso a consulta é invalidada e a tela se redesenha com o que o banco devolveu.

A tela nunca mostra como gravado algo que o banco não confirmou.

## Dinheiro

Inteiro em centavos em todo o app (`src/lib/dinheiro.ts`). O banco guarda reais em `numeric(14,2)`, que é decimal exato; `mappers.ts` multiplica por 100 na leitura e divide na escrita. Em `natus_registros.dados` (JSON) o valor já é gravado em centavos. Conta com taxa ou percentual termina em `arredondar()`.

## Dois modelos de armazenamento

| Modelo | Tabelas | Quando usar |
|---|---|---|
| Colunas tipadas | `natus_transacoes`, `natus_contas`, `natus_metas_financeiras`, `natus_aportes_meta` | Dado consultado e filtrado no banco |
| JSON por item | `natus_registros` (`tipo` + `dados jsonb`) | Módulo de uso pessoal cujo formato ainda muda e que não precisa de consulta no banco |

Quando um módulo de `natus_registros` precisar de relatório no banco, ele migra para tabela própria.

## Segurança em camadas

| Camada | Onde roda | Dá para burlar? |
|---|---|---|
| Rate limit do cliente | navegador | Sim — é só conforto |
| Rate limit de login e de escrita | Postgres (RPC e trigger) | Não |
| Identidade | Supabase Auth (JWT) | Não |
| Isolamento de dados | RLS por `auth.uid()` | Não |
| Auditoria | trigger `AFTER` | Não |
| Cabeçalhos (CSP, HSTS) | Vercel | Não |

`auth.users` é compartilhada com os outros apps do mesmo banco: o Natus não envia metadata no cadastro e não apaga o usuário na exclusão de dados.

## PWA

`vite-plugin-pwa` guarda os arquivos estáticos para o app abrir sem rede. **Não há gravação offline**: sem conexão, lançar ou editar falha com aviso.

## Decisões

| Decisão | Motivo |
|---|---|
| Só TanStack Query, sem store de dados | A cópia em Zustand causou relatório zerado, backup vazio e lançamento que não gravava (scorecard de 14/11/2026) |
| Supabase direto, sem API própria | Um a menos para manter; RLS resolve o isolamento |
| `natus_registros` em JSON | Dez módulos pessoais sem consulta cruzada não justificam dez tabelas |
| Sem purga automática | O histórico é do usuário e serve ao IRPF; apagar sozinho era o maior risco de perda de dado |
| Leitura de extrato no navegador | O arquivo do banco não precisa sair do aparelho |
| Rotas lazy + chunks manuais | Pacote inicial menor; gráficos só carregam onde são usados |
