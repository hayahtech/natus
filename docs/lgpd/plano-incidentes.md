# Plano de resposta a incidente de segurança — Natus

O que fazer quando um dado pessoal do Natus vaza, é acessado por quem não deveria, é alterado ou some (art. 48 da LGPD e Resolução CD/ANPD nº 15/2024).

- **Versão:** 1, de 12/12/2026
- **Responsável:** Renato Almeida Damásio, encarregado (DPO), `contato@hayahtech.com.br`
- **O que o Natus guarda:** [registro-operacoes.md](registro-operacoes.md)

> **O relógio.** Se o incidente pode causar **risco ou dano relevante** às pessoas, a ANPD e os afetados precisam ser avisados em até **3 dias úteis** contados de quando você soube. No Natus, quase todo vazamento de dado financeiro ou de família entra nesse caso. Na dúvida, comunique.

## 1. Como um incidente aparece

- Aviso do vigia do banco (`neshar`) no Telegram, ou resumo das 8h que não chegou.
- Advisor de segurança do Supabase acusando tabela ou função aberta.
- Usuário dizendo que viu dado que não é dele, ou que o dado dele sumiu ou mudou.
- Chave, senha ou `.env` aparecendo em commit, log, print ou conversa.
- Linhas inesperadas no `natus_audit_log` (alteração em massa, horário estranho).
- Aviso do Supabase, da Vercel ou do GitHub sobre acesso indevido.

**Anote a data e a hora em que você soube.** O prazo de 3 dias úteis começa aí.

## 2. Primeira hora: conter

Faça só o que para o vazamento, sem apagar nada que sirva de prova.

| Situação | O que fazer |
| --- | --- |
| Falha no app expondo dados | Voltar o deploy de produção para a versão anterior na Vercel (projeto `natus`). Se não der, pausar o projeto `natus` na Vercel: o site sai do ar, o banco fica intacto |
| Tabela ou função aberta no banco | Fechar com `revoke` ou política corrigida, **só no prefixo `natus_`**. Gravar a correção como migration no repo |
| Senha de um usuário vazada | Pedir para ele trocar a senha; encerrar as sessões dele no Supabase |
| Chave do Supabase vazada | **Não rotacionar sozinho:** o banco "rad" é compartilhado por ~30 apps e a rotação derruba todos. Avaliar o risco real e decidir conscientemente (regra global de operações destrutivas) |
| Segredo do natus vazado (variável da Vercel, token) | Trocar o segredo, guardar o novo no `hayah-raz` e republicar |

## 3. Primeiras 24 horas: entender

Responder por escrito, com evidência:

1. **O que aconteceu** e como foi descoberto.
2. **Quando começou** e quando parou.
3. **Quais dados.** Usar o registro das operações para listar as tabelas e os campos atingidos. Marcar se há dado de **menor de idade** ou de **saúde**.
4. **Quantas pessoas.** Contar os `user_id` atingidos e os familiares cadastrados por eles.
5. **Quem teve acesso** ao dado: um usuário, um robô, o público.

Onde procurar:

- `natus_audit_log`: o que mudou, quando e de qual usuário (guarda 12 meses).
- Logs do Supabase (`edge_logs` pelo conector): quais requisições chegaram, de onde e quando.
- Trilha do `neshar` e advisors de segurança do Supabase.
- Histórico do GitHub e da Vercel: o que foi publicado e quando.

**Avaliar o risco.** É relevante quando o vazamento pode causar dano material ou moral: dado financeiro, dado de saúde, dado de criança, dado que permite fraude ou constrangimento, ou muita gente atingida. Se o dado estava ilegível (cifrado) e a chave não vazou, o risco tende a ser baixo. Escrever a conclusão e o porquê.

## 4. Até 3 dias úteis: comunicar (se o risco for relevante)

**À ANPD:** pelo formulário de comunicação de incidente de segurança, no site da ANPD (gov.br/anpd). Se não houver tudo apurado no prazo, comunicar o que se sabe e completar depois (a resolução permite complementar).

**Aos usuários atingidos:** por e-mail, do `contato@hayahtech.com.br`, em linguagem simples.

A comunicação diz:

- o que aconteceu e quando;
- quais dados foram atingidos;
- quantas pessoas (aproximado, se ainda não houver o número exato);
- quais os riscos para a pessoa;
- o que já foi feito para conter e corrigir;
- o que a pessoa pode fazer para se proteger (trocar senha, ficar atenta a golpe usando os dados vazados);
- como falar com o encarregado.

Modelo do e-mail ao usuário:

> **Assunto:** Natus — aviso sobre seus dados
>
> Olá. Em [data], identificamos [o que aconteceu, em uma frase]. Foram atingidos os seguintes dados seus: [lista]. [Já corrigimos / estamos corrigindo] o problema: [o que foi feito].
>
> O risco para você é [explicar]. Recomendamos que [ação: trocar a senha, desconfiar de contato pedindo dados financeiros].
>
> Se tiver qualquer dúvida, responda este e-mail. Renato Almeida Damásio, encarregado de dados da HayaH Tech.

## 5. Depois: corrigir e registrar

1. Corrigir a causa de vez (branch → PR → `/crivo` → merge → deploy), com teste que impeça a volta do problema.
2. Medir antes e depois: a correção fecha mesmo o que estava aberto?
3. Registrar o incidente na tabela abaixo, **mesmo que não tenha sido comunicado à ANPD**. O registro fica guardado por **5 anos** (Resolução CD/ANPD nº 15/2024).
4. Atualizar o registro das operações e a política de privacidade, se algo mudou.

## 6. Registro de incidentes

| Data em que soube | O que aconteceu | Dados e pessoas atingidos | Risco relevante? Por quê | Comunicado à ANPD e aos titulares? Quando | O que foi corrigido |
| --- | --- | --- | --- | --- | --- |
| — | Nenhum incidente registrado até 12/12/2026 | — | — | — | — |
