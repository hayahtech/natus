# Registro das operações de tratamento — Natus

Registro exigido pelo art. 37 da LGPD: que dado o Natus trata, para quê, com qual base legal, onde fica, quem acessa e por quanto tempo.

- **Versão:** 1, de 12/12/2026
- **Controladora:** HayaH Tech
- **Encarregado (DPO):** Renato Almeida Damásio, `contato@hayahtech.com.br`
- **Revisar quando:** entrar tabela, tipo de registro, campo pessoal, prestador ou finalidade nova; ou uma vez por ano, o que vier primeiro.
- **Fonte de verdade do que existe no banco:** as migrations em [supabase/migrations/](../../supabase/migrations/). Se este registro divergir delas, o registro está errado.

> **Quando a LGPD não se aplica.** Se o Natus for usado só por pessoas físicas para fins particulares e não econômicos (o Renato e a família dele), a lei não se aplica (art. 4º, I). Este registro existe para o dia em que entrar usuário de fora.

## 1. Titulares

| Quem | Como entra no sistema |
| --- | --- |
| **Usuário** | Conta criada pela HayaH Tech (não há cadastro aberto na tela) |
| **Familiares do usuário** (cônjuge, filhos, pais, outros) | O usuário digita os dados deles na tela Família, em documentos e em beneficiários de seguro. Podem ser **menores de idade** |
| **Terceiros citados em lançamentos** (lojas, pessoas que recebem ou pagam) | Texto livre que o usuário digita na descrição de uma transação ou num extrato importado |

## 2. Operações

| # | Operação | Dados | Finalidade | Base legal | Onde fica | Por quanto tempo |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Login** | E-mail, senha (só o hash), nome opcional | Identificar o usuário e proteger a conta | Execução de contrato (art. 7º, V) | `auth.users`, Supabase | Enquanto a conta existir. **Não** é apagado pelo botão de exclusão (o login é compartilhado com outros apps da HayaH Tech); apagar a pedido, ver §5 |
| 2 | **Registros de entrada** | Data, hora e IP de cada login | Segurança da conta | Legítimo interesse (art. 7º, IX) | Logs do serviço de login do Supabase | Prazo definido pelo Supabase. **A conferir no painel** e escrever aqui e na política |
| 3 | **Limite de tentativas** | **E-mail digitado no login**, início da janela e contagem | Barrar força bruta no login | Legítimo interesse (art. 7º, IX) | `natus_auth_rate_limit` | **Sem prazo hoje.** A função só apaga janelas antigas do mesmo e-mail; em 12/12/2026 havia linha de 18/08/2026. **Pendente:** limpeza agendada, e a exclusão de conta não apaga esta tabela (ela não guarda `user_id`) |
| 4 | **Limite de gravação** | `user_id` e contagem por minuto | Barrar abuso na gravação | Legítimo interesse (art. 7º, IX) | `natus_rate_limits` | Apagado na exclusão de conta |
| 5 | **Contas bancárias** | Banco, apelido, tipo, saldo | Gestão financeira pessoal | Execução de contrato (art. 7º, V) | `natus_contas` | Até a exclusão de conta |
| 6 | **Transações** | Data, descrição, categoria, conta, valor, observação, pessoa da família dona | Gestão financeira e relatórios (inclusive IRPF) | Execução de contrato (art. 7º, V) | `natus_transacoes` | Até a exclusão de conta. Sem limpeza automática: o histórico serve ao IRPF |
| 7 | **Metas e aportes** | Nome da meta, valores, datas, observação | Planejamento financeiro | Execução de contrato (art. 7º, V) | `natus_metas_financeiras`, `natus_aportes_meta` | Até a exclusão de conta |
| 8 | **Família** | Nome, parentesco, **data de nascimento**, renda mensal, mesada, gastos, eventos | Orçamento e divisão de gastos da família | Execução de contrato (art. 7º, V). Para menores, ver §3 | `natus_registros` (`familia_*`) | Até a exclusão de conta |
| 9 | **Proteção e documentos** | Seguros (tipo, **inclusive saúde e vida**, seguradora, apólice, **beneficiário**), garantias (produto, nº de série, loja), documentos (nome, **categoria saúde**, familiar, validade) | Lembrar vencimentos e organizar coberturas | Execução de contrato (art. 7º, V). Possível dado sensível, ver §3 | `natus_registros` (`seguro`, `garantia`, `documento`) | Até a exclusão de conta |
| 10 | **Demais registros** | Investimentos, consórcios, dívidas, compras planejadas, recorrentes, regras de categoria, orçamento, cenários de aposentadoria | Gestão financeira | Execução de contrato (art. 7º, V) | `natus_registros` | Até a exclusão de conta |
| 11 | **Importação de extrato** | Conteúdo do arquivo OFX ou CSV | Lançar transações em lote | Execução de contrato (art. 7º, V) | O arquivo é lido **no navegador** e não sobe. Sobem só as transações que o usuário confirma (operação 6) | O arquivo não é guardado |
| 12 | **Histórico de alterações** | O que foi criado, editado ou apagado, com os valores antes e depois | Rastrear mudanças e investigar erro ou incidente | Legítimo interesse (art. 7º, IX) | `natus_audit_log` | **12 meses**, limpeza diária no pg_cron (`natus-purgar-audit-log`). Apagado também na exclusão de conta |
| 13 | **Preferências no aparelho** | Tema, filtros, checklist, notificações; cópia antiga de regras, cifrada | Lembrar a escolha do usuário naquele aparelho | Execução de contrato (art. 7º, V) | Navegador do usuário | Até a exclusão de conta (o botão limpa) ou até o usuário limpar o navegador |
| 14 | **Exportação** | Todos os dados do usuário em JSON ou CSV | Acesso e portabilidade (art. 18, II e V) | Cumprimento de obrigação legal (art. 7º, II) | Arquivo baixado no aparelho do usuário | Fica com o usuário |

## 3. Pontos de atenção

- **Menores de idade (art. 14).** Os dados de filhos (nome, data de nascimento, mesada) são inseridos pelo próprio pai ou mãe, para a gestão financeira da família. O tratamento precisa atender ao melhor interesse da criança: não usar esses dados para nada além da tela Família, e nunca expô-los fora da conta do usuário.
- **Possível dado sensível (art. 11).** Seguro de saúde, documento da categoria "saúde" e despesas médicas lançadas para o IRPF revelam informação de saúde. O Natus não pede esse dado, mas o usuário pode digitá-lo. A proteção é a mesma dos demais dados: RLS por usuário, sem acesso de `anon` e sem uso fora da finalidade. Se um dia o Natus passar a **pedir** dado de saúde, é preciso uma RIPD (relatório de impacto, art. 38) antes.
- **Texto livre.** Descrição, observação e notas podem conter dado de terceiros. Nada é lido ou analisado fora da conta do usuário.
- **Cadastro compartilhado.** O login vive em `auth.users`, compartilhado pelos ~30 apps do banco "rad". Hoje, 6 gatilhos de outros apps (checkpoint, jejum, checklist, pizza ×2, trato) criam linhas próprias para **qualquer** conta nova, inclusive conta do Natus. A política de privacidade avisa isso. Corrigir exige mudar os gatilhos desses apps, fora do Natus.

## 4. Prestadores de serviço (operadores, art. 39)

| Operador | O que faz | Dados a que tem acesso | Onde | Contrato de tratamento (DPA) |
| --- | --- | --- | --- | --- |
| **Supabase** | Banco, login, agendamento de tarefas | Todos os dados das operações 1 a 12 | AWS `sa-east-1`, São Paulo | **A conferir** se está aceito na conta da HayaH Tech |
| **Vercel** | Entrega o site ao navegador | IP e cabeçalhos de quem acessa o site. Não recebe dado financeiro | Rede global da Vercel | **A conferir** se está aceito na conta da HayaH Tech |
| **GitHub** | Guarda o código e roda o CI | Nenhum dado de usuário (os testes não usam dado real) | EUA | Não se aplica |

Não há compartilhamento com terceiros para outra finalidade, venda de dados, publicidade nem rastreador no site.

## 5. Direitos do titular (art. 18)

| Direito | Como atender | Prazo |
| --- | --- | --- |
| Confirmação e acesso | Minha Conta → Exportar (JSON ou CSV) | Na hora |
| Correção | Na própria tela do dado | Na hora |
| Portabilidade | Minha Conta → Exportar | Na hora |
| Eliminação dos dados do Natus | Minha Conta → Excluir meus dados (`natus_excluir_conta()`) | Na hora |
| Eliminação do login e das linhas que outros apps criaram no cadastro | Pedido por e-mail. **Executar à mão**, conferindo antes que a pessoa não usa outro app da HayaH Tech com o mesmo login | 15 dias |
| Informação sobre compartilhamento | Este registro, seção 4 | 15 dias |
| Oposição ou revisão | Pedido por e-mail ao encarregado | 15 dias |

Pedido por e-mail: confirmar a identidade da pessoa antes de agir, respondendo pelo próprio e-mail cadastrado na conta. Registrar data do pedido, o que foi feito e data da resposta.

## 6. Medidas de segurança (art. 46)

- RLS com FORCE em todas as tabelas `natus_*`; cada usuário vê só as próprias linhas.
- `anon` (sem login) sem nenhuma permissão nas tabelas `natus_*`.
- Funções do banco com `EXECUTE` revogado de `PUBLIC`; só as necessárias liberadas.
- Limite de tentativas no login e limite de gravação por minuto.
- HTTPS em tudo, com HSTS e CSP restritiva (`vercel.json`).
- Nada do usuário em `localStorage` além de preferência; a cópia antiga de regras é cifrada (AES-GCM 256).
- Sem rastreador e fora dos buscadores (`robots.txt` com `Disallow: /`).
- Vigia do banco (`neshar`) avisa no Telegram quando o banco adoece.
- **Pendente:** ligar a proteção contra senha vazada no login do Supabase (painel → Authentication).

Resposta a vazamento: [plano-incidentes.md](plano-incidentes.md).
