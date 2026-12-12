import { Link } from "react-router-dom";
import { ArrowLeft, Shield, Database, Clock, UserCheck, Trash2, Globe, Lock } from "lucide-react";
import { formatDate } from "@/lib/format";

const LAST_UPDATED = "2026-12-12";
const APP_NAME = "Natus";
const ENTITY = "HayaH Tech";
const ENCARREGADO = "Renato Almeida Damásio";
const DPO_EMAIL = "contato@hayahtech.com.br";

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
            Política de Privacidade
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Última atualização: {formatDate(LAST_UPDATED)}
          </p>
        </div>

        {/* Intro */}
        <p className="text-sm text-muted-foreground leading-relaxed">
          O <strong>{APP_NAME}</strong> é um aplicativo da <strong>{ENTITY}</strong>, que é a
          controladora dos seus dados (quem decide como eles são tratados). Estamos comprometidos com a
          proteção dos seus dados pessoais, em conformidade com a{" "}
          <strong>Lei Geral de Proteção de Dados (LGPD — Lei 13.709/2018)</strong>. Esta
          política explica quais dados coletamos, por que coletamos, como os
          protegemos e quais são seus direitos.
        </p>

        {/* 1. Dados Coletados */}
        <Section icon={Database} title="1. Dados coletados">
          <p>Coletamos apenas os dados estritamente necessários para o funcionamento do serviço:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Dados de cadastro:</strong> nome (opcional), e-mail e senha (hash criptográfico).
            </li>
            <li>
              <strong>Dados financeiros:</strong> transações, contas bancárias, metas financeiras,
              regras de categorização e regras recorrentes que você insere voluntariamente.
            </li>
            <li>
              <strong>Documentos importados:</strong> extratos bancários, faturas de cartão e notas
              de corretagem enviados por você. O processamento inicial ocorre inteiramente no seu
              navegador (client-side); somente os dados extraídos são enviados ao servidor após sua
              confirmação explícita.
            </li>
            <li>
              <strong>Dados técnicos:</strong> o serviço de login (Supabase) registra data, hora e
              endereço IP de cada entrada, para segurança da conta.
            </li>
          </ul>
        </Section>

        {/* 2. Finalidade */}
        <Section icon={Shield} title="2. Finalidade do tratamento">
          <p>Seus dados são utilizados exclusivamente para:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Fornecer o serviço de gestão financeira pessoal.</li>
            <li>Gerar relatórios, gráficos e análises financeiras para você.</li>
            <li>Categorizar transações automaticamente, com base em regras que você cria.</li>
            <li>Calcular relatórios de IRPF (uso pessoal, sem envio à Receita Federal).</li>
            <li>Manter a segurança da sua conta (rate limiting, autenticação).</li>
          </ul>
          <p>
            <strong>Não vendemos, compartilhamos ou usamos seus dados para publicidade.</strong>
          </p>
        </Section>

        {/* 3. Base Legal */}
        <Section icon={UserCheck} title="3. Base legal (Art. 7º LGPD)">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Execução de contrato (Art. 7º, V):</strong> o tratamento é necessário para
              prestar o serviço que você usa — guardar e organizar suas finanças.
            </li>
            <li>
              <strong>Legítimo interesse (Art. 7º, IX):</strong> para segurança da plataforma
              (controle de tentativas de acesso e registros de entrada).
            </li>
          </ul>
          <p>
            Não usamos seus dados para nada que dependa de consentimento, como publicidade ou
            perfilamento.
          </p>
        </Section>

        {/* 4. Armazenamento e Seguranca */}
        <Section icon={Lock} title="4. Armazenamento e segurança">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Dados em trânsito são protegidos por <strong>HTTPS</strong> (TLS).
            </li>
            <li>
              Dados em repouso são armazenados em banco de dados PostgreSQL gerenciado pelo
              Supabase, com criptografia em repouso (AES-256).
            </li>
            <li>
              No aparelho ficam só preferências (tema, filtros) e, quando existir, cópia antiga de
              regras, criptografada com <strong>AES-GCM 256-bit</strong> via Web Crypto API.
            </li>
            <li>
              Senhas nunca são armazenadas em texto puro — apenas hashes bcrypt.
            </li>
            <li>
              Autenticação com rate limiting para prevenir ataques de força bruta.
            </li>
            <li>
              Row Level Security (RLS) no banco de dados garante que cada usuário acessa
              apenas seus próprios dados.
            </li>
          </ul>
        </Section>

        {/* 5. Transferencia Internacional */}
        <Section icon={Globe} title="5. Onde os dados ficam e quem nos ajuda">
          <p>
            Seus dados ficam em banco de dados do <strong>Supabase</strong>, em servidores da AWS
            em <strong>São Paulo, Brasil</strong>. Usamos dois prestadores de serviço (operadores),
            que tratam dados só para nos atender:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Supabase</strong> — banco de dados e login.</li>
            <li><strong>Vercel</strong> — entrega do site ao seu navegador; não guarda seus dados financeiros.</li>
          </ul>
          <p>
            As duas empresas são dos Estados Unidos. Se o suporte técnico delas precisar acessar o
            ambiente, isso segue os termos de tratamento de dados de cada uma. Veja a{" "}
            <a
              href="https://supabase.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              Política de Privacidade do Supabase
            </a>.
          </p>
        </Section>

        {/* 6. Guarda dos dados */}
        <Section icon={Clock} title="6. Por quanto tempo guardamos">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Seus dados financeiros ficam guardados <strong>enquanto sua conta existir</strong>.
              Nada é apagado automaticamente: o histórico é seu e serve, por exemplo, para a
              declaração de imposto de renda.
            </li>
            <li>
              Você pode exportar tudo ou excluir todos os seus dados a qualquer momento em
              Minha Conta. A exclusão é imediata e não pode ser desfeita.
            </li>
            <li>
              O histórico de alterações (o que foi criado, editado ou apagado e quando) fica guardado
              por 12 meses e é apagado automaticamente depois disso.
            </li>
          </ul>
        </Section>

        {/* 7. Direitos do Titular */}
        <Section icon={UserCheck} title="7. Seus direitos (Art. 18 LGPD)">
          <p>Você tem direito a:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Acessar</strong> seus dados — disponível em Minha Conta {"→"} Exportar Dados.
            </li>
            <li>
              <strong>Corrigir</strong> dados incompletos ou desatualizados diretamente na
              interface.
            </li>
            <li>
              <strong>Eliminar</strong> seus dados — disponível em Minha Conta {"→"} Excluir meus dados.
            </li>
            <li>
              <strong>Portar</strong> seus dados em formato aberto (JSON/CSV) — disponível em
              Minha Conta {"→"} Exportar Dados.
            </li>
            <li>
              <strong>Opor-se</strong> ao tratamento ou pedir a exclusão a qualquer momento.
            </li>
            <li>
              <strong>Solicitar informações</strong> sobre compartilhamento de dados (não
              compartilhamos com terceiros).
            </li>
          </ul>
          <p>
            Para exercer qualquer direito, acesse <strong>Minha Conta</strong> ou entre em
            contato pelo e-mail{" "}
            <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline">
              {DPO_EMAIL}
            </a>. Respondemos em até 15 dias.
          </p>
        </Section>

        {/* 8. Exclusao */}
        <Section icon={Trash2} title="8. Exclusão de dados">
          <p>
            Você pode excluir seus dados a qualquer momento em{" "}
            <strong>Minha Conta {"→"} Excluir meus dados</strong>. A exclusão é imediata,
            irreversível e abrange:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Todas as transações, contas, metas, aportes, regras e lançamentos recorrentes.</li>
            <li>O histórico de alterações.</li>
            <li>O que estiver guardado no navegador, e a sessão é encerrada.</li>
          </ul>
          <p>
            <strong>O botão não apaga o seu login</strong> (e-mail e senha). Ele é compartilhado
            com outros aplicativos da {ENTITY}, e apagá-lo encerraria também o seu acesso a eles.
            Para apagar o login, ou dados que outros aplicativos da {ENTITY} tenham criado
            automaticamente junto com o seu cadastro, escreva para{" "}
            <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline">
              {DPO_EMAIL}
            </a>{" "}
            — fazemos em até 15 dias.
          </p>
        </Section>

        {/* Footer */}
        <div className="border-t border-border pt-6 text-xs text-muted-foreground space-y-1">
          <p>
            <strong>{ENTITY}</strong> (controladora) — Encarregado de Proteção de Dados (DPO):{" "}
            {ENCARREGADO},{" "}
            <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline">
              {DPO_EMAIL}
            </a>
          </p>
          <p>
            Este documento pode ser atualizado periodicamente. Alterações significativas
            serão comunicadas por e-mail ou notificação no aplicativo.
          </p>
        </div>
      </div>
    </div>
  );
}
