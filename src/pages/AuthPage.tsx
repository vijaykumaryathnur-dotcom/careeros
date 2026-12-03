import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Flame, Lock, Moon, Sun } from 'lucide-react';
import { useCareer } from '../context/careerStore';

export function AuthPage() {
  const {
    theme,
    toggleTheme,
    isFirebaseReady,
    signInWithFirebase,
    signUpWithFirebase,
    signInWithGoogleFirebase,
    enterDemoMode,
  } = useCareer();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setLoading(true);
    const res =
      mode === 'signin'
        ? await signInWithFirebase(email, password)
        : await signUpWithFirebase(email, password, fullName || 'Vijay Kumar Yathnur');
    setLoading(false);

    if (res.error) {
      setStatusMsg(res.error);
    } else {
      navigate('/dashboard');
    }
  };

  const handleGoogleSignIn = async () => {
    setStatusMsg(null);
    setLoading(true);
    const res = await signInWithGoogleFirebase();
    setLoading(false);
    if (res.error) {
      setStatusMsg(res.error);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--bg-canvas)] p-4 sm:p-8 text-[var(--text-primary)]">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2 font-display text-base font-bold"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--text-primary)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-orange)]" />
          </span>
          CareerOS
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>

      <div className="mx-auto my-8 grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:grid-cols-12">
        {/* Left Editorial Panel */}
        <div className="flex flex-col justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-7 md:col-span-5 md:border-b-0 md:border-r">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
              Workspace Access
            </span>
            <h1 className="mt-2 font-display text-2xl font-semibold leading-tight">
              Your career telemetry, signed in with Firebase.
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              Sign in with Firebase Email/Password or Google Auth to personalize your workspace—or enter the pre-loaded Demo Workspace immediately.
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Flame className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
              <span>
                {isFirebaseReady ? 'Firebase Auth Connected' : 'Firebase Env Not Set'}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {isFirebaseReady
                ? 'Live Firebase Email & Google authentication is active.'
                : 'Add VITE_FIREBASE_API_KEY, AUTH_DOMAIN, and PROJECT_ID to .env for live sign-in, or use Demo Mode below.'}
            </p>
          </div>
        </div>

        {/* Right Form */}
        <div className="p-7 sm:p-9 md:col-span-7">
          <div className="mb-6 flex gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-1">
            <button
              type="button"
              onClick={() => setMode('signin')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-fullname" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Vijay Kumar Yathnur"
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3.5 text-xs focus:border-[var(--accent-orange)] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vijay@university.edu"
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3.5 text-xs focus:border-[var(--accent-orange)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3.5 text-xs focus:border-[var(--accent-orange)] focus:outline-none"
              />
            </div>

            {statusMsg && (
              <p className="rounded-lg border border-[var(--accent-orange)]/40 bg-[var(--accent-orange-soft)] px-3 py-2 text-xs text-[var(--text-primary)]">
                {statusMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] text-xs font-semibold text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7] disabled:opacity-50"
            >
              <Lock className="h-3.5 w-3.5" />
              {loading
                ? 'Authenticating...'
                : mode === 'signin'
                ? 'Sign In with Firebase'
                : 'Create Firebase Account'}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50"
            >
              Continue with Google (Firebase)
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
              Or Explore Immediately
            </span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          <button
            type="button"
            onClick={() => {
              enterDemoMode('Vijay Kumar Yathnur');
              navigate('/dashboard');
            }}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-orange)] hover:text-[var(--accent-orange)]"
          >
            Enter Demo Workspace (Vijay Kumar Yathnur)
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <p className="text-center text-[11px] text-[var(--text-secondary)]">
        Demo data is stored locally in your browser until you sign in with Firebase.
      </p>
    </div>
  );
}
