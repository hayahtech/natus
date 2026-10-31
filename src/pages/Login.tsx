import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, Mail, Lock, ArrowRight, Zap, User, UserPlus } from 'lucide-react';
import arteMarca from '@/assets/login-natus.webp';

// Cor das bordas da arte: o painel continua a imagem sem emenda
const FUNDO_MARCA = '#0a1418';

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
      {/* Painel esquerdo — arte da marca (logo e slogan já vêm na imagem) */}
      <div
        className="hidden lg:flex relative items-center justify-center overflow-hidden"
        style={{ width: '50%', backgroundColor: FUNDO_MARCA }}
      >
        <img
          src={arteMarca}
          alt="Natus — sua vida financeira sob controle"
          width={1536}
          height={1024}
          className="login-arte relative w-full h-auto max-h-full object-contain"
        />
      </div>

      {/* Painel direito — formulário */}
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">

          {/* Cabeçalho */}
          <div className="mb-8 text-center">
            <img
              src={arteMarca}
              alt="Natus — sua vida financeira sob controle"
              width={1536}
              height={1024}
              className="lg:hidden w-full h-auto rounded-2xl mb-8 shadow-[0_18px_40px_-20px_rgb(10_20_24/0.6)]"
            />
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
