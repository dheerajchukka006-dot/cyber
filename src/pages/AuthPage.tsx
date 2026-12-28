import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { mapAuthError } from '../lib/firebase.ts';
import type { RouteKey } from '../../shared/types.ts';
import { ArchitecturalImage } from '../components/ArchitecturalImage.tsx';

type AuthMode = 'login' | 'register' | 'reset';

export function AuthPage({ onNavigate }: { onNavigate: (route: RouteKey) => void }) {
  const { user, signIn, signInEmail, registerEmail, requestPasswordReset, resendVerification } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await signIn();
      onNavigate('dashboard');
    } catch (err) {
      setFeedback({ ok: false, text: mapAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      if (mode === 'login') {
        await signInEmail(email, password);
        onNavigate('dashboard');
      } else if (mode === 'register') {
        await registerEmail(email, password, displayName);
        setFeedback({
          ok: true,
          text: 'Account created. A verification email has been sent—verify your address before saving progress.',
        });
      } else {
        await requestPasswordReset(email);
        setFeedback({
          ok: true,
          text: 'If an account matches that address, a password reset link has been sent.',
        });
      }
    } catch (err) {
      setFeedback({ ok: false, text: mapAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen pt-16 bg-[#101010] text-[#F2EBDD] grid grid-cols-1 lg:grid-cols-12">
      <div className="lg:col-span-6 relative hidden lg:block">
        <ArchitecturalImage
          slot="hero"
          alt="OBSIDIAN architectural vault"
          className="h-full w-full"
          overlayClassName="bg-gradient-to-r from-[#101010]/30 to-[#101010]"
        />
      </div>

      <div className="lg:col-span-6 flex items-center justify-center px-6 py-16 lg:px-16">
        <div className="w-full max-w-md">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-3">Member Access</p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium leading-tight mb-4">
            {user ? 'You are signed in.' : mode === 'register' ? 'Create account.' : mode === 'reset' ? 'Reset password.' : 'Enter OBSIDIAN.'}
          </h1>

          {user ? (
            <div className="space-y-5">
              <p className="text-sm text-[#B8B0A3]">
                Authenticated as <span className="text-[#F2EBDD]">{user.email}</span>.
                {!user.emailVerified ? ' Your email address is pending verification.' : ''}
              </p>
              {!user.emailVerified ? (
                <button
                  type="button"
                  onClick={async () => {
                    await resendVerification();
                    setFeedback({ ok: true, text: 'Verification email re-sent.' });
                  }}
                  className="w-full py-3 text-xs font-semibold border border-[#C7A875]/45 text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors cursor-pointer"
                >
                  Resend Verification Email
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="w-full btn-champagne py-3.5 text-xs font-semibold tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Open Student Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn()}
                className="w-full btn-champagne py-3.5 text-xs font-semibold tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                Continue with Google
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="my-7 flex items-center gap-4 text-xs text-[#80664A]">
                <span className="h-px flex-1 bg-[#F2EBDD]/10" />
                <span>or with email</span>
                <span className="h-px flex-1 bg-[#F2EBDD]/10" />
              </div>

              <div className="flex gap-5 border-b border-[#F2EBDD]/10 mb-6 text-xs">
                {(['login', 'register', 'reset'] as AuthMode[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setMode(item);
                      setFeedback(null);
                    }}
                    className={`pb-2.5 capitalize transition-colors cursor-pointer ${
                      mode === item
                        ? 'text-[#C7A875] border-b border-[#C7A875] font-semibold'
                        : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
                    }`}
                  >
                    {item === 'login' ? 'Sign In' : item === 'register' ? 'Register' : 'Reset'}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
                {mode === 'register' ? (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs text-[#B8B0A3] mb-1.5">Full Name</label>
                    <input
                      id="auth-name"
                      required
                      maxLength={100}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-[#191817] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                    />
                  </div>
                ) : null}

                <div>
                  <label htmlFor="auth-email" className="block text-xs text-[#B8B0A3] mb-1.5">Email Address</label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#191817] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                  />
                </div>

                {mode !== 'reset' ? (
                  <div>
                    <label htmlFor="auth-password" className="block text-xs text-[#B8B0A3] mb-1.5">Password</label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-[#191817] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                    />
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 text-xs font-semibold tracking-wider border border-[#C7A875]/50 text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy
                    ? 'Processing...'
                    : mode === 'register'
                      ? 'Create Account'
                      : mode === 'reset'
                        ? 'Send Reset Email'
                        : 'Sign In with Email'}
                </button>
              </form>
            </>
          )}

          {feedback ? (
            <p className={`mt-5 text-xs leading-relaxed ${feedback.ok ? 'text-[#C7A875]' : 'text-[#F2EBDD]'}`}>
              {feedback.text}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
