import { AlertCircle, KeyRound, Lock, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { type AuthSession, getCognitoConfig, signInWithCognito } from '../lib/auth.js';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (session: AuthSession) => void;
}

export function AuthModal({ open, onClose, onSignedIn }: AuthModalProps) {
  const cognito = getCognitoConfig();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const session = await signInWithCognito(email.trim(), password);
      onSignedIn(session);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close sign-in modal"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/15 text-sky-300">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Cognito Sign-In</h2>
              <p className="text-xs text-slate-400">Optional production authentication</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {cognito.configured ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
              Connected to User Pool <code className="font-mono">{cognito.userPoolId}</code>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="auth-email">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="volunteer@example.org"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-medium text-slate-300"
                htmlFor="auth-password"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign in with Cognito'}
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-700 bg-slate-950 p-3.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <p className="font-semibold text-white">Demo Role Mode is active</p>
                <p className="mt-1 text-slate-400">
                  Use the 1-click Donor / Shelter switcher in the navbar for local LocalStack demos.
                </p>
              </div>
            </div>
            <p className="text-slate-400">
              To enable AWS Cognito email/password sign-in, set these environment variables from
              your SAM stack outputs and rebuild:
            </p>
            <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-sky-300">
{`VITE_COGNITO_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=<CognitoUserPoolId>
VITE_COGNITO_CLIENT_ID=<CognitoClientId>`}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
