import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { loginAccount, registerAccount, setAuthToken } from '../api';
import type { AuthUser } from '../types';

interface AuthGateProps {
  heading?: string;
  subtitle?: string;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthGate({
  heading = 'Sign in to continue',
  subtitle = 'An account is required to complete checkout and store purchased digital keys.',
  onAuthenticated,
}: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result =
        mode === 'login'
          ? await loginAccount({ email, password })
          : await registerAccount({ email, displayName, password });
      setAuthToken(result.token);
      onAuthenticated(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#4f2ca8] bg-[#1f0a4d] p-6 sm:p-8">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#fad318]/15 text-[#fad318]">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-white">{heading}</h2>
          <p className="mt-1 text-sm text-[#c2b8e0]">{subtitle}</p>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 rounded-md border border-[#3d2180] bg-[#140732] p-1">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`rounded-sm py-2 text-xs font-bold transition-colors ${
            mode === 'login' ? 'bg-[#fad318] text-[#140732]' : 'text-[#c2b8e0] hover:text-white'
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`rounded-sm py-2 text-xs font-bold transition-colors ${
            mode === 'register' ? 'bg-[#fad318] text-[#140732]' : 'text-[#c2b8e0] hover:text-white'
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-[#c2b8e0]">
              Display name
            </label>
            <input
              id="auth-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Alex Mercer"
              className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3.5 py-2.5 text-sm text-white placeholder-[#7a6aa8] focus:border-[#fad318] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-[#c2b8e0]">
            Email address
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="buyer@example.com"
            className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3.5 py-2.5 text-sm text-white placeholder-[#7a6aa8] focus:border-[#fad318] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-[#c2b8e0]">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3.5 py-2.5 text-sm text-white placeholder-[#7a6aa8] focus:border-[#fad318] focus:outline-none"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-red-400/50 bg-red-950/40 px-3 py-2 text-xs text-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-[#fad318] px-5 py-3 text-sm font-extrabold text-[#140732] transition-colors hover:bg-[#ffe047] disabled:opacity-60"
        >
          {submitting
            ? 'Please wait...'
            : mode === 'login'
              ? 'Sign in and continue'
              : 'Create account and continue'}
        </button>
      </form>
    </div>
  );
}
