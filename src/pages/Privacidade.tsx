import { Link } from "react-router-dom";
import { ArrowLeft, Shield, Database, Clock, UserCheck, Trash2, Globe, Lock } from "lucide-react";

const LAST_UPDATED = "2026-05-24";
const APP_NAME = "Natus";
const ENTITY = "Natus Finanças";
const DPO_EMAIL = "privacidade@natus.app";

interface SectionProps {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}

function Section({ icon: Icon, title, children }: SectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-primary shrink-0" />
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
      </div>
      <div className="text-sm text-muted-foreground leading-relaxed space-y-2 pl-7">
        {children}
      </div>
    </section>
  );
}

export default function Privacidade() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12 space-y-10">
        {/* Header */}
        <div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline mb-6"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Link>
          <h1 className="text-3xl font-bold text-foreground">
            Politica de Privacidade
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Ultima atualizacao: {LAST_UPDATED}
          </p>
        </div>

        {/* Intro */}
        <p className="text-sm text-muted-foreground leading-relaxed">
          O <strong>{APP_NAME}</strong> respeita sua privacidade e esta comprometido com a
          protecao dos seus dados pessoais, em conformidade com a{" "}
          <strong>Lei Geral de Protecao de Dados (LGPD — Lei 13.709/2018)</strong>. Esta
          politica explica quais dados coletamos, por que coletamos, como os
          protegemos e quais sao seus direitos.
        </p>

        {/* 1. Dados Coletados */}
        <Section icon={Database} title="1. Dados coletados">
          <p>Coletamos apenas os dados estritamente necessarios para o funcionamento do servico:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Dados de cadastro:</strong> nome (opcional), e-mail e senha (hash criptografico).
            </li>
            <li>
              <strong>Dados financeiros:</strong> transacoes, contas bancarias, metas financeiras,
              regras de categorizacao e regras recorrentes que voce insere voluntariamente.
            </li>
            <li>
              <strong>Documentos importados:</strong> extratos bancarios, faturas de cartao e notas
              de corretagem enviados por voce. O processamento inicial ocorre inteiramente no seu
              navegador (client-side); somente os dados extraidos sao enviados ao servidor apos sua
              confirmacao explicita.
            </li>
            <li>
              <strong>Dados tecnicos:</strong> enderecos IP (apenas em logs de seguranca),
              identificadores de sessao e timestamps de acesso.
            </li>
          </ul>
        </Section>

        {/* 2. Finalidade */}
        <Section icon={Shield} title="2. Finalidade do tratamento">
          <p>Seus dados sao utilizados exclusivamente para:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Fornecer o servico de gestao financeira pessoal.</li>
            <li>Gerar relatorios, graficos e analises financeiras para voce.</li>
            <li>Categorizar transacoes automaticamente, com base em regras que voce cria.</li>
            <li>Calcular relatorios de IRPF (uso pessoal, sem envio a Receita Federal).</li>
            <li>Manter a seguranca da sua conta (rate limiting, autenticacao).</li>
          </ul>
          <p>
            <strong>Nao vendemos, compartilhamos ou usamos seus dados para publicidade.</strong>
          </p>
        </Section>

        {/* 3. Base Legal */}
        <Section icon={UserCheck} title="3. Base legal (Art. 7o LGPD)">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Consentimento (Art. 7o, I):</strong> ao criar sua conta, voce consente com o
              tratamento dos dados conforme descrito nesta politica.
            </li>
            <li>
              <strong>Execucao de contrato (Art. 7o, V):</strong> o tratamento e necessario para
              prestar o servico contratado.
            </li>
            <li>
              <strong>Legitimo interesse (Art. 7o, IX):</strong> para seguranca da plataforma
              (prevencao de fraude, rate limiting, logs de acesso).
            </li>
          </ul>
        </Section>

        {/* 4. Armazenamento e Seguranca */}
        <Section icon={Lock} title="4. Armazenamento e seguranca">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Dados em transito sao protegidos por <strong>TLS 1.3</strong> (HTTPS).
            </li>
            <li>
              Dados em repouso sao armazenados em banco de dados PostgreSQL gerenciado pelo
              Supabase, com criptografia em repouso (AES-256).
            </li>
            <li>
              Dados locais (cache offline, regras locais) sao criptografados com{" "}
              <strong>AES-GCM 256-bit</strong> via Web Crypto API.
            </li>
            <li>
              Senhas nunca sao armazenadas em texto puro — apenas hashes bcrypt.
            </li>
            <li>
              Autenticacao com rate limiting para prevenir ataques de forca bruta.
            </li>
            <li>
              Row Level Security (RLS) no banco de dados garante que cada usuario acessa
              apenas seus proprios dados.
            </li>
          </ul>
        </Section>

        {/* 5. Transferencia Internacional */}
        <Section icon={Globe} title="5. Transferencia internacional de dados">
          <p>
            Seus dados sao armazenados em servidores do <strong>Supabase</strong> (AWS),
            que podem estar localizados fora do Brasil. A transferencia e amparada por:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Clausulas contratuais padrao conforme Art. 33, II, (b) da LGPD.
            </li>
            <li>
              Seu consentimento especifico ao criar a conta (Art. 33, VIII).
            </li>
          </ul>
          <p>
            Para mais informacoes sobre a seguranca da infraestrutura, consulte a{" "}
            <a
              href="https://supabase.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              Politica de Privacidade do Supabase
            </a>.
          </p>
        </Section>

        {/* 6. Retencao */}
        <Section icon={Clock} title="6. Prazo de retencao">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Seus dados financeiros sao mantidos por ate <strong>5 (cinco) anos</strong> a
              partir da data de criacao, ou enquanto sua conta estiver ativa — o que for maior.
            </li>
            <li>
              Transacoes com mais de 5 anos sao automaticamente excluidas, salvo se voce
              optar por mante-las.
            </li>
            <li>
              Ao excluir sua conta, todos os dados sao removidos em ate 30 dias.
            </li>
            <li>
              Logs de seguranca sao mantidos por 12 meses para fins de auditoria e
              prevencao de fraude.
            </li>
          </ul>
        </Section>

        {/* 7. Direitos do Titular */}
        <Section icon={UserCheck} title="7. Seus direitos (Art. 18 LGPD)">
          <p>Voce tem direito a:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Acessar</strong> seus dados — disponivel em Minha Conta {"->"} Exportar Dados.
            </li>
            <li>
              <strong>Corrigir</strong> dados incompletos ou desatualizados diretamente na
              interface.
            </li>
            <li>
              <strong>Eliminar</strong> seus dados — disponivel em Minha Conta {"->"} Excluir Conta.
            </li>
            <li>
              <strong>Portar</strong> seus dados em formato aberto (JSON/CSV) — disponivel em
              Minha Conta {"->"} Exportar Dados.
            </li>
            <li>
              <strong>Revogar consentimento</strong> a qualquer momento, excluindo sua conta.
            </li>
            <li>
              <strong>Solicitar informacoes</strong> sobre compartilhamento de dados (nao
              compartilhamos com terceiros).
            </li>
          </ul>
          <p>
            Para exercer qualquer direito, acesse <strong>Minha Conta</strong> ou entre em
            contato pelo e-mail{" "}
            <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline">
              {DPO_EMAIL}
            </a>.
          </p>
        </Section>

        {/* 8. Exclusao */}
        <Section icon={Trash2} title="8. Exclusao de dados">
          <p>
            Voce pode excluir sua conta e todos os dados a qualquer momento em{" "}
            <strong>Minha Conta {"->"} Excluir minha conta</strong>. A exclusao e irreversivel e
            abrange:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Todas as transacoes, contas, metas e aportes.</li>
            <li>Regras de categorizacao e recorrencia (locais e remotas).</li>
            <li>Cache e dados offline no navegador.</li>
            <li>Conta de autenticacao e sessoes ativas.</li>
          </ul>
        </Section>

        {/* Footer */}
        <div className="border-t border-border pt-6 text-xs text-muted-foreground space-y-1">
          <p>
            <strong>{ENTITY}</strong> — Encarregado de Protecao de Dados (DPO):{" "}
            <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline">
              {DPO_EMAIL}
            </a>
          </p>
          <p>
            Este documento pode ser atualizado periodicamente. Alteracoes significativas
            serao comunicadas por e-mail ou notificacao no aplicativo.
          </p>
        </div>
      </div>
    </div>
  );
}
