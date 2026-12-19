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
        className="fixed inset-0 bg-[#0B161D]/70 backdrop-blur-sm"
      />

      <div className="wool-panel relative z-10 w-full max-w-md rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1F4E43]/20 bg-[#E6F0ED] text-[#1F4E43]">
              <KeyRound className="h-4 w-4" strokeWidth={1.9} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#182226]">Account Sign-In</h2>
              <p className="text-xs text-[#5A6870]">Optional AWS Cognito authentication</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E0D5] p-1.5 text-[#5A6870] transition hover:border-[#182226] hover:text-[#182226]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {cognito.configured ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="rounded-xl border border-[#1F4E43]/20 bg-[#E6F0ED] px-3 py-2 text-[11px] text-[#1F4E43]">
              Connected to User Pool <code className="font-mono font-medium">{cognito.userPoolId}</code>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-[#C85A32]/35 bg-[#FDF1EC] px-3 py-2 text-xs text-[#8D3718]">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#C85A32]" />
                {error}
              </div>
            )}

            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-[#182226]"
                htmlFor="auth-email"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="volunteer@example.org"
                className="wool-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-[#182226]"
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
                className="wool-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#C85A32] px-4 py-2.5 text-sm font-semibold text-[#FAF8F4] transition hover:bg-[#B04A25] disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign in with Cognito'}
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-3 text-xs leading-relaxed text-[#5A6870]">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E0D5] bg-white p-3.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A32]" />
              <div>
                <p className="font-semibold text-[#182226]">Demo role switcher is active</p>
                <p className="mt-1 text-[#5A6870]">
                  Use the 1-click Donor and Shelter toggle in the header for local walkthroughs.
                </p>
              </div>
            </div>
            <p>
              To enable AWS Cognito email/password sign-in, set these variables from your SAM
              stack outputs and rebuild:
            </p>
            <pre className="overflow-x-auto rounded-xl border border-[#DCEBF2]/15 bg-[#0B161D] p-3 font-mono text-[11px] text-[#DCEBF2]">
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
