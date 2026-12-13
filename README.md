<div align="center">

<img src="public/natus-icon-192.png" alt="Natus" width="88" height="88" />

# Natus

**Gestão financeira pessoal, do lançamento do dia ao imposto de renda.**

Contas, orçamento, metas, dívidas, investimentos e família em um só lugar,<br />
com regras de dinheiro de sistema bancário e privacidade desde o desenho.

[![CI](https://github.com/hayahtech/natus/actions/workflows/ci.yml/badge.svg)](https://github.com/hayahtech/natus/actions/workflows/ci.yml)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Testes](https://img.shields.io/badge/testes-378%20unit%C3%A1rios%20%2B%20e2e-2E7D5B)
![LGPD](https://img.shields.io/badge/LGPD-exportar%20e%20excluir%20dados-5B6B7A)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-1F6FEB)](LICENSE)

[Em produção](https://natus-lime.vercel.app) · [Arquitetura](ARCHITECTURE.md) · [Índice do projeto](INDEX.md) · [Histórico](CHANGELOG.md)

</div>

---

## Por que o Natus existe

Planilha financeira funciona até o dia em que não funciona: um centavo que some no arredondamento, um extrato importado duas vezes, um recibo médico que não aparece na hora da declaração. O Natus nasceu para ser o lugar onde o dinheiro da casa fica **certo**, e não só organizado.

Foi construído por quem passou 13 anos em finanças corporativas (contas a pagar e receber, tesouraria, crédito) e trouxe para a vida pessoal o mesmo rigor: valor exato, nada apagado sem pedido, cada número explicável.

> O acesso é por conta liberada: não há cadastro aberto. O código está público para quem quiser conhecer como ele foi feito.

## O que ele faz

| Área                 | Recursos                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Dia a dia**        | Contas e cartões, movimentações, lançamentos recorrentes, regras de categoria automática                                      |
| **Importação**       | Extrato e fatura em **OFX e CSV**, lidos no próprio navegador, com categorização e descarte de duplicados; nota de corretagem |
| **Planejamento**     | Orçamento familiar, metas com aportes, compras planejadas, dívidas, consórcios                                                |
| **Patrimônio**       | Investimentos, simulação de aposentadoria, seguros, garantias e documentos                                                    |
| **Família**          | Lançamento por pessoa, divisão de despesas com acerto do mês, mesada                                                          |
| **Análise**          | Painel, análise de gastos, índice de saúde financeira                                                                         |
| **Imposto de renda** | Relatório para o IRPF, doações do exercício, gastos por pessoa                                                                |
| **Seus dados**       | Exportação completa (planilha e backup JSON) e exclusão da conta, conforme o art. 18 da LGPD                                  |

Funciona como PWA: instala no celular e abre como aplicativo.

## Como foi construído

Algumas decisões que valem mais do que a lista de bibliotecas:

**Dinheiro é inteiro, em centavos.** Nenhum valor monetário passa por ponto flutuante. O app calcula em centavos, o banco guarda decimal exato (`numeric(14,2)`), e a conversão acontece em um único arquivo, [`src/api/mappers.ts`](src/api/mappers.ts). Leitura, arredondamento e divisão vivem em [`src/lib/dinheiro.ts`](src/lib/dinheiro.ts), cobertos por teste.

**O banco é a única fonte da verdade.** Não existe cópia local dos dados nem store paralelo: as telas leem pelo TanStack Query e cada gravação só aparece depois que o banco confirma. Uma versão anterior com store espelhado gerava relatório zerado e lançamento que não gravava. Ela foi removida, e o motivo está registrado em [ARCHITECTURE.md](ARCHITECTURE.md).

**Segurança no banco, não no navegador.** Não há servidor próprio: o navegador fala direto com o Supabase, e quem protege cada linha é a política de acesso (RLS) por usuário, com `FORCE RLS`, permissões mínimas, limite de taxa e teto de volume por usuário aplicados em triggers.

**Cálculo é função pura.** IRPF, saúde financeira, recorrências, divisão entre pessoas e leitura de extrato ficam em [`src/lib`](src/lib), sem React e sem rede, e por isso são testados isoladamente.

**Nada some sozinho.** Não há purga automática de lançamentos: o histórico serve à declaração de anos anteriores. A exclusão acontece só a pedido do usuário.

```mermaid
flowchart LR
    U[Navegador / PWA] -->|HTTPS + JWT| SB
    subgraph App[React SPA na Vercel]
      P[Páginas] --> H[Hooks de dados<br/>TanStack Query]
      H --> M[mappers.ts<br/>reais ↔ centavos]
      P --> L[lib/ · cálculo puro]
    end
    M --> SB
    subgraph SB[Supabase]
      A[Auth] --- R[RLS por usuário]
      R --- T[(tabelas natus_*)]
      T --> G[Triggers: auditoria,<br/>limites, dono do registro]
    end
```

## Stack

| Camada      | Tecnologia                                            |
| ----------- | ----------------------------------------------------- |
| Interface   | React 18, TypeScript (`strict`), Vite 6, PWA          |
| Componentes | shadcn/ui, Radix, Tailwind CSS                        |
| Dados       | TanStack Query 5 sobre Supabase (Postgres, Auth, RLS) |
| Formulários | React Hook Form + Zod 4                               |
| Gráficos    | Recharts                                              |
| Testes      | Vitest, Testing Library, Playwright                   |
| Entrega     | GitHub Actions, Vercel                                |

Tipografia própria e servida pelo próprio app (Switzer, Bricolage Grotesque, Newsreader e IBM Plex Mono), em dois modos de cor: **Linho** (claro) e **Grafite**.

## Qualidade

- **378 testes unitários** em 29 arquivos: dinheiro, IRPF, extrato, categorias, limites, validação, hooks e componentes.
- **Testes de ponta a ponta** com Playwright: login, LGPD, uso offline, lançamento e fumaça.
- **Scripts de verificação do banco** que conferem permissões, RLS e tetos e desfazem tudo ao final ([`supabase/tests`](supabase/tests)).
- **CI a cada push e PR**: lint, typecheck, testes e build. Lint e TypeScript com zero erros e zero avisos.
- **Testes que guardam a casa**: um reprova se a política de segurança (CSP) aceitar curinga; outro reprova se o [índice do projeto](INDEX.md) apontar para arquivo que não existe.
- Avaliação periódica com nota e fila de melhorias em [SCORECARD.md](SCORECARD.md).

## Segurança e privacidade

- Acesso a dados isolado por usuário no banco, com `FORCE RLS` em todas as tabelas e nenhum acesso sem login.
- Cabeçalhos de produção rígidos: CSP com destino exato, HSTS, bloqueio de moldura e isolamento de origem ([`vercel.json`](vercel.json)).
- Exportações protegidas contra injeção de fórmula em planilha.
- Histórico de alterações somente leitura, guardado por 12 meses.
- Registro das operações de tratamento e plano de resposta a incidente em [`docs/lgpd`](docs/lgpd).

Encontrou uma falha? Escreva para **contato@hayahtech.com.br** (também em [`/.well-known/security.txt`](https://natus-lime.vercel.app/.well-known/security.txt)). Toda mensagem é lida e respondida.

## Rodar localmente

Requisitos: Node 20 ou superior e um projeto Supabase com as migrations de [`supabase/migrations`](supabase/migrations) aplicadas.

```bash
npm install
cp .env.example .env    # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev
```

| Comando             | O que faz                            |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Servidor de desenvolvimento          |
| `npm run typecheck` | Checagem de tipos                    |
| `npm run lint`      | ESLint                               |
| `npm test`          | Testes unitários (Vitest)            |
| `npm run test:e2e`  | Testes de ponta a ponta (Playwright) |
| `npm run build`     | Typecheck e build de produção        |

## Onde está cada coisa

| Para entender…                                               | Leia                                     |
| ------------------------------------------------------------ | ---------------------------------------- |
| Telas, regras, migrations e testes, um por linha             | [INDEX.md](INDEX.md)                     |
| Camadas, fluxo de gravação e decisões de arquitetura         | [ARCHITECTURE.md](ARCHITECTURE.md)       |
| Banco: políticas, funções e cuidados antes de mudar o schema | [supabase/README.md](supabase/README.md) |
| O que mudou e quando                                         | [CHANGELOG.md](CHANGELOG.md)             |
| Nota atual do projeto e próximos passos                      | [SCORECARD.md](SCORECARD.md)             |

## Licença

Distribuído sob a [licença MIT](LICENSE). Você pode estudar, adaptar e reutilizar o código, mantendo o aviso de copyright da HayaH Tech.

---

<div align="center">

Feito no Brasil pela **[HayaH Tech](mailto:contato@hayahtech.com.br)** · software financeiro e cibersegurança

</div>
