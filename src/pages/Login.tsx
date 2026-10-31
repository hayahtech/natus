import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, Mail, Lock, ArrowRight, AlertCircle } from 'lucide-react';
import arteMarca from '@/assets/login-natus.webp';

// Cor das bordas da arte: o painel continua a imagem sem emenda
const FUNDO_MARCA = '#0a1418';

const CAMPO = 'login-campo w-full pl-11 pr-4 h-12 rounded-xl text-[15px] outline-none text-foreground placeholder:text-muted-foreground/70';
const ROTULO = 'block text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.12em]';
const ICONE = 'login-icone absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signInWithEmail } = useAuth();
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
    if (!password) { setError('Insira sua senha'); return; }
    setLoading(true); setError('');
    try {
      const result = await signInWithEmail(email, password);
      if (!result?.error) navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar. Tente novamente.');
    } finally {
      setLoading(false);
    }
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary mb-3">Área restrita</p>
            <h1 className="font-display text-[1.75rem] sm:text-[2rem] leading-[1.1] font-semibold tracking-tight text-foreground mb-2">
              Acesse sua conta
            </h1>
            <p className="text-sm text-muted-foreground">Informe seu e-mail e senha.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5" noValidate>
            <div className="space-y-2">
              <label htmlFor="email" className={ROTULO}>E-mail</label>
              <div className="relative">
                <input id="email" type="email" placeholder="seu@email.com.br" autoComplete="email"
                  value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} className={CAMPO} />
                <Mail className={ICONE} />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className={ROTULO}>Senha</label>
              <div className="relative">
                <input id="password" type="password" placeholder="••••••••" autoComplete="current-password"
                  value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading} className={CAMPO} />
                <Lock className={ICONE} />
              </div>
            </div>

            {error && (
              <div role="alert" className="login-aviso login-aviso-erro px-4 py-3 rounded-xl text-sm flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="login-entrar group w-full h-12 rounded-xl text-[15px] font-semibold flex items-center justify-center gap-2 text-primary-foreground disabled:opacity-60"
            >
              {loading
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Entrando...</>
                : <>Entrar <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></>}
            </button>
          </form>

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
