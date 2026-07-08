import { useState } from 'react';
import { useAuth } from '../state/auth';

export function Login() {
  const { signUp, signIn } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const { error, needsEmailConfirm } = await signUp(email, password, displayName || email.split('@')[0]);
        if (error) {
          setError(error);
        } else if (needsEmailConfirm) {
          setNotice('Check your email to confirm your account, then sign in.');
          setMode('signin');
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) setError(error);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="mb-8 flex flex-col items-center gap-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent-2">
          <svg width="28" height="28" viewBox="0 0 32 32">
            <path
              d="M16 4c1 4-3 6-3 10a4 4 0 0 0 8 0c0-1.5-.6-2.3-1.2-3.1.9.3 3.2 2 3.2 6a6 6 0 1 1-12 0c0-5.5 3.8-8 5-12.9z"
              fill="white"
            />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-text">TVTime</h1>
        <p className="text-sm text-muted">Track what you watch</p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5">
        <div className="mb-4 flex rounded-lg bg-surface-3 p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 rounded-md py-1.5 transition-colors ${mode === 'signup' ? 'bg-accent text-white' : 'text-muted'}`}
          >
            Sign up
          </button>
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`flex-1 rounded-md py-1.5 transition-colors ${mode === 'signin' ? 'bg-accent text-white' : 'text-muted'}`}
          >
            Log in
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted">Display name</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Prasad"
                className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}
          {notice && <p className="text-sm text-good">{notice}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}
          </button>
        </div>
      </form>

      <p className="mt-6 max-w-sm text-center text-xs text-muted">
        Your watch history, follows, and ratings are saved to your account and sync across devices.
      </p>
    </div>
  );
}
