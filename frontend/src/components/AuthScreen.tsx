import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { ApiError, billBuddyApi, setStoredToken } from '../services/api';
import type { User } from '../types/api';

interface AuthScreenProps {
  initialNotice?: string | null;
  onAuthenticated: (user: User) => void;
}

type AuthMode = 'login' | 'register';

export function AuthScreen({ initialNotice, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialNotice || null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === 'register' && trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register' && password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (mode === 'login' && !password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const response =
        mode === 'register'
          ? await billBuddyApi.register({
              name: trimmedName,
              email: trimmedEmail,
              password,
            })
          : await billBuddyApi.login({
              email: trimmedEmail,
              password,
            });

      setStoredToken(response.token);
      onAuthenticated(response.user);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-5 py-10 sm:px-8 lg:px-12">
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left Editorial Brand Column */}
        <div className="lg:col-span-6">
          <div className="mb-8 inline-flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-3 w-3 rotate-45 bg-[#F2C14E]"
            />
            <span className="font-display text-xl font-semibold tracking-tight text-[#B49FCC]">
              Bill<span className="text-[#F2C14E]">Buddy</span>
            </span>
          </div>

          <h1 className="font-display text-4xl font-semibold leading-[1.12] tracking-tight text-[#B49FCC] sm:text-5xl">
            Split shared expenses with{' '}
            <span className="text-[#F2C14E]">zero friction</span>.
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-[#9C88B5]">
            Track trips, flatmate bills, and group dinners in Indian Rupees.
            BillBuddy simplifies balances automatically so everyone settles in
            fewer transfers.
          </p>

          <dl className="mt-10 divide-y divide-[#8A76A3]/18 border-t border-[#8A76A3]/18">
            <div className="flex items-baseline justify-between gap-4 py-4">
              <dt className="text-sm font-medium text-[#B49FCC]">
                Flexible Split Modes
              </dt>
              <dd className="text-sm text-[#f2c14e]">
                Equal · Exact ₹ · Percentage
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-4">
              <dt className="text-sm font-medium text-[#B49FCC]">
                Simplified Debts
              </dt>
              <dd className="text-sm text-[#f2c14e]">
                Net balances &amp; one-click settle
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-4">
              <dt className="text-sm font-medium text-[#B49FCC]">
                Transparent Ledger
              </dt>
              <dd className="font-mono text-sm tabular-nums text-[#F2C14E]">
                INR (₹) precision
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Glass Auth Panel */}
        <div className="lg:col-span-6">
          <div className="glass-panel mx-auto w-full max-w-md rounded-2xl p-6 sm:p-8">
            {/* Segmented Mode Toggle */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 rounded-xl border border-[#8A76A3]/20 bg-[#121215]/75 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#6B5B7B]/45 text-[#f2c14e] shadow-sm'
                    : 'text-[#b49fcc] hover:text-[#C4B2DC]'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#6B5B7B]/45 text-[#f2c14e] shadow-sm'
                    : 'text-[#b49fcc] hover:text-[#C4B2DC]'
                }`}
              >
                Sign Up
              </button>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-2xl font-semibold text-[#B49FCC]">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="mt-1.5 text-sm text-[#9C88B5]">
                {mode === 'login'
                  ? 'Sign in to view your groups and settle balances.'
                  : 'Start splitting expenses with friends in seconds.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E295A8]/35 bg-[#E295A8]/10 px-4 py-3 text-sm text-[#F5C6D2]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E295A8]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-sm font-medium text-[#A28EBB]"
                  >
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    required
                    className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-sm font-medium text-[#A28EBB]"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-[#A28EBB]"
                  >
                    Password
                  </label>
                  {mode === 'register' && (
                    <span className="text-xs text-[#8874A1]">
                      Minimum 6 characters
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      mode === 'login' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'register'
                        ? 'Create a password'
                        : 'Enter your password'
                    }
                    required
                    minLength={mode === 'register' ? 6 : undefined}
                    className="glass-input w-full rounded-xl py-3 pl-4 pr-11 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8874A1] transition-colors hover:text-[#B49FCC] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2C14E] px-5 py-3 text-sm font-semibold text-[#141417] transition-all hover:bg-[#F7D174] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C14E] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'login' ? 'Log In' : 'Create Account'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-[#8874A1]">
              {mode === 'login' ? (
                <>
                  New to BillBuddy?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-medium text-[#F2C14E] underline-offset-4 hover:underline cursor-pointer"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-medium text-[#F2C14E] underline-offset-4 hover:underline cursor-pointer"
                  >
                    Log in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
