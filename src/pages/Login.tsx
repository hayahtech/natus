import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  Loader2, Mail, Lock, ArrowRight, ArrowLeft, Send, KeyRound, User, UserPlus, AlertCircle, CheckCircle2,
} from 'lucide-react';
import arteMarca from '@/assets/login-natus.webp';

// Cor das bordas da arte: o painel continua a imagem sem emenda
const FUNDO_MARCA = '#0a1418';

const CAMPO = 'login-campo w-full pl-11 pr-4 h-12 rounded-xl text-[15px] outline-none text-foreground placeholder:text-muted-foreground/70';
const ROTULO = 'block text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.12em]';
const ICONE = 'login-icone absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none';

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

  const alternarCadastro = () => {
    setIsSignUp(!isSignUp); setUseMagicLink(false); setError(''); setSuccessMessage(''); setPassword(''); setNome('');
  };

  return (
    <div className="login-tela min-h-screen flex flex-col lg:flex-row">
      {/* Arte da marca — logo e slogan já vêm na imagem */}
      <div
        className="login-painel relative flex items-center justify-center overflow-hidden lg:w-[54%] lg:min-h-screen"
        style={{ backgroundColor: FUNDO_MARCA }}
      >
        <img
          src={arteMarca}
          alt="Natus — sua vida financeira sob controle"
          width={1536}
          height={1024}
          className="login-arte relative w-full h-auto lg:max-h-full object-contain"
        />
      </div>

      {/* Formulário */}
      <div className="login-lado relative flex-1 flex items-start lg:items-center justify-center px-5 pb-10 lg:px-10 lg:py-10">
        <div className="login-cartao relative w-full max-w-[400px] rounded-[1.375rem] p-7 sm:p-9 -mt-12 lg:mt-0">

          <div className="mb-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary mb-3">
              {isSignUp ? 'Nova conta' : useMagicLink ? 'Acesso por e-mail' : 'Acesso'}
            </p>
            <h1 className="font-display text-[1.75rem] sm:text-[2rem] leading-[1.1] font-semibold tracking-tight text-foreground mb-2">
              {isSignUp ? 'Crie sua conta' : 'Bem-vindo de volta'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isSignUp
                ? 'Leva menos de um minuto.'
                : useMagicLink
                  ? 'Mandamos um link de acesso para o seu e-mail.'
                  : 'Entre para ver suas finanças.'}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5" noValidate>
            {isSignUp && (
              <div className="space-y-2">
                <label htmlFor="nome" className={ROTULO}>Nome</label>
                <div className="relative">
                  <input id="nome" type="text" placeholder="Seu nome" autoComplete="name"
                    value={nome} onChange={(e) => setNome(e.target.value)} disabled={loading} className={CAMPO} />
                  <User className={ICONE} />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="email" className={ROTULO}>E-mail</label>
              <div className="relative">
                <input id="email" type="email" placeholder="seu@email.com.br" autoComplete="email"
                  value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} className={CAMPO} />
                <Mail className={ICONE} />
              </div>
            </div>

            {(isSignUp || !useMagicLink) && (
              <div className="space-y-2">
                <label htmlFor="password" className={ROTULO}>Senha</label>
                <div className="relative">
                  <input id="password" type="password" placeholder="••••••••"
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading} className={CAMPO} />
                  <Lock className={ICONE} />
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
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  Li e aceito a{' '}
                  <Link to="/privacidade" target="_blank" className="text-primary font-medium underline underline-offset-2 hover:opacity-80">
                    Política de Privacidade
                  </Link>{' '}
                  e consinto com o tratamento dos meus dados pessoais conforme a LGPD.
                </span>
              </label>
            )}

            {error && (
              <div role="alert" className="login-aviso login-aviso-erro px-4 py-3 rounded-xl text-sm flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> <span>{error}</span>
              </div>
            )}
            {successMessage && (
              <div role="status" className="login-aviso login-aviso-ok px-4 py-3 rounded-xl text-sm flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" /> <span>{successMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="login-entrar group w-full h-12 rounded-xl text-[15px] font-semibold flex items-center justify-center gap-2 text-primary-foreground disabled:opacity-60"
            >
              {loading
                ? <><Loader2 className="h-4 w-4 animate-spin" /> {isSignUp ? 'Criando...' : 'Entrando...'}</>
                : isSignUp
                  ? <><UserPlus className="h-4 w-4" /> Criar conta</>
                  : useMagicLink
                    ? <>Enviar link de acesso <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>
                    : <>Entrar <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></>
              }
            </button>
          </form>

          <div className="flex items-center gap-3 my-7" aria-hidden="true">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent to-border" />
            <span className="text-[10px] font-semibold tracking-[0.25em] uppercase text-muted-foreground">ou</span>
            <div className="flex-1 h-px bg-gradient-to-l from-transparent to-border" />
          </div>

          <div className="grid gap-2.5">
            {!isSignUp && (
              <button
                type="button"
                onClick={() => { setUseMagicLink(!useMagicLink); setError(''); setPassword(''); }}
                disabled={loading}
                className="login-secundario h-11 rounded-xl text-sm font-medium flex items-center justify-center gap-2"
              >
                {useMagicLink
                  ? <><KeyRound className="h-4 w-4" /> Prefiro usar senha</>
                  : <><Mail className="h-4 w-4" /> Receber link por e-mail</>}
              </button>
            )}
            <button
              type="button"
              onClick={alternarCadastro}
              disabled={loading}
              className="login-secundario h-11 rounded-xl text-sm font-medium flex items-center justify-center gap-2"
            >
              {isSignUp
                ? <><ArrowLeft className="h-4 w-4" /> Já tenho conta</>
                : <><UserPlus className="h-4 w-4" /> Criar conta</>}
            </button>
          </div>

          <p className="mt-7 text-center text-xs text-muted-foreground">
            Ao entrar você concorda com nossa{' '}
            <Link to="/privacidade" className="font-medium text-primary underline-offset-2 hover:underline">
              Política de Privacidade
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
