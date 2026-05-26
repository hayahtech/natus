# TypeScript Strict — Status

Estado da migracao para `strict: true` e proximos passos de qualidade.

## Estado atual (2026-05-25)

```json
{
  "strict": true,                       // ✅ COMPLETO
  "noUnusedLocals": false,              // proximo
  "noUnusedParameters": false,          // proximo
  "noFallthroughCasesInSwitch": false   // proximo
}
```

**Resultado:** `npx tsc --noEmit` retorna zero erros. TypeScript strict mode esta 100% ativo.

## Historico da migracao

| Data | Flag | Erros corrigidos | Commits |
|------|------|------------------|---------|
| 2026-05-24 | `strictNullChecks: true` | 6 erros (Investimentos, parseNotaCorretagem) | `f41d74f` |
| 2026-05-24 | `strict: true` em `src/lib/` | ~15 erros (parametros implicitos) | `f41d74f` |
| 2026-05-24 | `strict: true` em `src/stores/` | ~8 erros (Zustand generics) | `8375e8f` |
| 2026-05-24 | `strict: true` em `src/hooks/` | ~12 erros (callbacks, parametros) | `6c8319d` |
| 2026-05-24 | `strict: true` em `src/pages/` + `src/components/` | ~20 erros | `bc5a636` |

**Total corrigido:** ~61 erros em 4 commits, sem nenhum `@ts-ignore` ou `as any`.

## Proximas flags — limpeza de codigo

| Ordem | Flag | Esforco | Beneficio |
|-------|------|---------|-----------|
| 1 | `noUnusedLocals: true` | Baixo (apagar dead code) | Menos ruido, bundle menor |
| 2 | `noUnusedParameters: true` | Baixo (prefixar `_param`) | Callbacks limpos |
| 3 | `noFallthroughCasesInSwitch: true` | Trivial | Evita bugs silenciosos |

### Como aplicar

```bash
# 1. Ligar flag em tsconfig.app.json
# 2. Ver erros:
npx tsc --noEmit

# 3. Para noUnusedLocals: apagar variaveis mortas
# 4. Para noUnusedParameters: prefixar com _ (ex: _event: MouseEvent)
# 5. Rodar testes:
npm test
```

## Convencoes do projeto

- **Nunca** `// @ts-ignore` — usar `// @ts-expect-error <razao>` (falha quando erro desaparece)
- **Nunca** `as any` — preferir type assertion especifica `as Tipo` ou validacao Zod
- Para JSON externo (`localStorage`, `fetch`): validar com Zod schema antes de usar
- Callbacks de `map/filter/reduce`: anotar parametros explicitamente

```ts
// Preferir
items.map((item: Transacao) => item.valor * 2)

// Evitar
items.map((i) => i.valor * 2)
```
