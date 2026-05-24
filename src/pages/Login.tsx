import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, Mail, Lock, BarChart3, ArrowRight, Zap, TrendingUp, Shield, Target, User, UserPlus } from 'lucide-react';

function GoldDivider() {
  return (
    <div className="flex items-center gap-3 my-6">
      <div className="flex-1 h-px bg-gradient-to-r from-transparent to-primary/30" />
      <span className="text-[10px] font-bold tracking-[0.25em] uppercase px-1 text-primary/60">ou</span>
      <div className="flex-1 h-px bg-gradient-to-l from-transparent to-primary/30" />
    </div>
  );
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [useMagicLink, setUseMagicLink] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [nome, setNome] = useState('');
  const [aceitouLGPD, setAceitouLGPD] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const { signInWithEmail, signInWithMagicLink, signUpWithEmail } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const root = document.documentElement;
    const had = root.classList.contains('dark');
    root.classList.remove('dark');
    root.classList.add('light');
    return () => {
      if (had) {
        root.classList.remove('light');
        root.classList.add('dark');
      }
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { setError('Insira seu e-mail'); return; }
    setLoading(true); setError(''); setSuccessMessage('');
    try {
      if (isSignUp) {
        if (!password) { setError('Insira uma senha'); setLoading(false); return; }
        if (password.length < 6) { setError('A senha deve ter no minimo 6 caracteres'); setLoading(false); return; }
        if (!aceitouLGPD) { setError('Voce precisa aceitar a Politica de Privacidade para criar sua conta'); setLoading(false); return; }
        const result = await signUpWithEmail(email, password, nome ? { nome } : undefined);
        if (result?.error) throw result.error;
        setSuccessMessage('Conta criada! Verifique seu e-mail para confirmar.');
        setEmail(''); setPassword(''); setNome('');
      } else if (useMagicLink) {
        await signInWithMagicLink(email);
        setSuccessMessage('Link enviado! Verifique seu e-mail.');
        setEmail('');
      } else {
        if (!password) { setError('Insira sua senha'); setLoading(false); return; }
        const result = await signInWithEmail(email, password);
        if (!result?.error) navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Painel esquerdo — decorativo */}
      <div className="hidden lg:flex relative flex-col justify-between overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-primary/70" style={{ width: '44%' }}>
        {/* Fio separador */}
        <div className="absolute inset-y-0 right-0 w-[3px] bg-gradient-to-b from-transparent via-primary-foreground/20 to-transparent" />

        {/* Padrão geométrico sutil */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'linear-gradient(hsl(var(--primary-foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary-foreground)) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute top-0 right-0 w-32 h-32 opacity-10 bg-primary-foreground"
          style={{ clipPath: 'polygon(100% 0%, 0% 0%, 100% 100%)' }} />
        <div className="absolute bottom-0 left-0 w-64 h-64 opacity-10 bg-primary-foreground"
          style={{ clipPath: 'polygon(0% 100%, 0% 30%, 70% 100%)' }} />

        {/* Logo e tagline */}
        <div className="relative z-10 p-10 pt-14">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-xl bg-primary-foreground/20 flex items-center justify-center font-bold text-primary-foreground text-base border border-primary-foreground/30">
              N
            </div>
            <span className="text-lg font-bold tracking-wide text-primary-foreground">Natus Finanças</span>
          </div>
          <h1 className="text-3xl font-bold leading-snug text-primary-foreground mb-3">
            Controle total<br />
            <span className="text-primary-foreground/70">das suas finanças</span>
          </h1>
          <p className="text-sm text-primary-foreground/50 leading-relaxed max-w-xs">
            Metas, investimentos, orçamento familiar e muito mais — tudo em um só lugar.
          </p>
        </div>

        {/* Pilares */}
        <div className="relative z-10 p-10 pb-12 space-y-4">
          {[
            { icon: <Target className="h-4 w-4" />, text: 'Metas financeiras com acompanhamento real' },
            { icon: <TrendingUp className="h-4 w-4" />, text: 'Investimentos e carteira consolidada' },
            { icon: <Shield className="h-4 w-4" />, text: 'Saúde financeira e proteção patrimonial' },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-lg flex items-center justify-center text-primary-foreground/80 bg-primary-foreground/10 border border-primary-foreground/20 shrink-0">
                {item.icon}
              </span>
              <span className="text-sm text-primary-foreground/60">{item.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Painel direito — formulário */}
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">

          {/* Cabeçalho */}
          <div className="mb-8 text-center">
            <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-primary" />
              </div>
              <span className="font-bold text-base text-foreground">Natus Finanças</span>
            </div>

            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-2xl font-bold mb-1 text-foreground">
              {isSignUp ? 'Crie sua conta' : 'Bem-vindo de volta'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isSignUp ? 'Preencha os dados para começar' : useMagicLink ? 'Receba um link de acesso por e-mail' : 'Entre na sua conta'}
            </p>
          </div>

          {/* Formulário */}
          <form onSubmit={handleLogin} className="space-y-4">
            {isSignUp && (
              <div className="space-y-1.5">
                <label htmlFor="nome" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Nome
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    id="nome"
                    type="text"
                    placeholder="Seu nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    disabled={loading}
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all bg-muted/50 border border-border text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                E-mail
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  id="email"
                  type="email"
                  placeholder="seu@email.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all bg-muted/50 border border-border text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {(isSignUp || !useMagicLink) && (
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all bg-muted/50 border border-border text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            )}

            {isSignUp && (
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={aceitouLGPD}
                  onChange={(e) => setAceitouLGPD(e.target.checked)}
                  disabled={loading}
                  className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary"
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  Li e aceito a{' '}
                  <Link to="/privacidade" target="_blank" className="text-primary underline hover:text-primary/80">
                    Politica de Privacidade
                  </Link>{' '}
                  e consinto com o tratamento dos meus dados pessoais conforme a LGPD.
                </span>
              </label>
            )}

            {error && (
              <div className="px-4 py-3 rounded-xl text-sm flex items-center gap-2 bg-destructive/10 border border-destructive/20 text-destructive">
                <span className="shrink-0">⚠</span> {error}
              </div>
            )}
            {successMessage && (
              <div className="px-4 py-3 rounded-xl text-sm flex items-center gap-2 bg-primary/10 border border-primary/20 text-primary">
                <span className="shrink-0">✓</span> {successMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md disabled:opacity-60"
            >
              {loading
                ? <><Loader2 className="h-4 w-4 animate-spin" /> {isSignUp ? 'Criando...' : 'Entrando...'}</>
                : isSignUp
                  ? <><UserPlus className="h-4 w-4" /> Criar conta</>
                  : useMagicLink
                    ? <><Zap className="h-4 w-4" /> Enviar link de acesso</>
                    : <><ArrowRight className="h-4 w-4" /> Entrar</>
              }
            </button>
          </form>

          <GoldDivider />

          {!isSignUp && (
            <button
              type="button"
              onClick={() => { setUseMagicLink(!useMagicLink); setError(''); setPassword(''); }}
              disabled={loading}
              className="w-full py-3 rounded-xl text-sm font-semibold border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-muted/50 transition-all"
            >
              {useMagicLink ? '🔑 Prefiro usar senha' : '✉ Entrar sem senha (magic link)'}
            </button>
          )}

          <button
            type="button"
            onClick={() => { setIsSignUp(!isSignUp); setUseMagicLink(false); setError(''); setSuccessMessage(''); setPassword(''); setNome(''); }}
            disabled={loading}
            className="w-full mt-3 py-3 rounded-xl text-sm font-semibold border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-muted/50 transition-all"
          >
            {isSignUp ? '← Voltar para login' : 'Criar conta'}
          </button>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Ao entrar você concorda com nossa{' '}
            <Link to="/privacidade" className="underline text-primary/70 hover:text-primary">
              Política de Privacidade
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
