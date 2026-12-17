import React, { useState } from 'react';
import { EmailAuthSetupNotice } from '../components/EmailAuthSetupNotice';
import { EmailVerificationGate } from '../components/EmailVerificationGate';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import { BrandLogo, GoogleIcon, Icon, StatusBadge } from '../components/UI';
import {
  dashboardPathForRole,
  roleDisplayName,
  useApp,
  type AuthResult,
} from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { isValidEmail } from '../utils/validation';

export const AdminPortalPage: React.FC = () => {
  const { navigate } = useRouter();
  const {
    signInWithGoogle,
    signInWithEmail,
    signOutUser,
    isAdmin,
    firebaseUser,
    emailVerified,
    profile,
  } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<AuthResult | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  if (firebaseUser && !emailVerified) {
    return <EmailVerificationGate expectedRole="admin" adminVariant />;
  }

  const needsEmailSetup =
    authError?.code === 'auth/operation-not-allowed' ||
    authError?.code === 'auth/configuration-not-found';

  const handleGoogleAdmin = async () => {
    setBusy(true);
    setAuthError(null);
    const res = await signInWithGoogle('admin');
    setBusy(false);
    if (res.ok && res.isAdmin) {
      navigate('/admin');
      return;
    }
    if (!res.ok && res.code !== 'auth/popup-closed-by-user' && res.code !== 'auth/cancelled-popup-request') {
      setAuthError(res);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!isValidEmail(email)) {
      setAuthError({ ok: false, message: 'Please enter a valid administrator email address.' });
      return;
    }
    if (!password) {
      setAuthError({ ok: false, message: 'Please enter your password.' });
      return;
    }
    setBusy(true);
    const res = await signInWithEmail(email, password, 'admin');
    setBusy(false);
    if (res.ok) {
      setPassword('');
      if (res.isAdmin && !res.needsVerification) {
        navigate('/admin');
      }
      return;
    }
    setAuthError(res);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between">
          <BrandLogo adminVariant subtitle="Admin Console" onClick={() => navigate('/')} />
          <div className="flex items-center gap-md">
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className="font-label text-label-md text-on-surface-variant hover:text-primary"
            >
              Student / Parent Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('/teacher-portal')}
              className="font-label text-label-md text-on-surface-variant hover:text-primary"
            >
              Teacher Portal
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-md py-xl">
        <div className="max-w-md w-full bg-surface border border-outline rounded-md p-lg lg:p-xl shadow-sm flex flex-col gap-lg">
          <div className="flex flex-col items-center text-center gap-sm">
            <div className="w-12 h-12 rounded-[8px] bg-navy text-on-navy flex items-center justify-center">
              <Icon name="admin_panel_settings" className="text-[24px]" />
            </div>
            <h1 className="font-headline text-headline-md text-navy">Administrator Login</h1>
            <StatusBadge label="Restricted Portal • No Public Sign-Up" tone="neutral" icon="lock" />
            <p className="font-body text-body-md text-secondary-text">
              Authorized administrators verify teacher credentials, approve listings, and monitor platform safety.
            </p>
          </div>

          {isAdmin && firebaseUser && (
            <div className="p-md rounded-[8px] bg-success-container text-on-success-container flex flex-col gap-sm">
              <p className="font-label text-label-lg">Signed in as verified admin ({firebaseUser.email})</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="flex-1 py-2 rounded-[8px] bg-navy text-on-navy font-label text-label-md"
                >
                  Open Administrator Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-3 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy font-label text-label-md"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {!isAdmin && firebaseUser && emailVerified && profile && (
            <div className="p-md rounded-[8px] bg-warning-container text-on-warning-container flex flex-col gap-sm">
              <p className="font-body text-body-md">
                You are currently signed in as a <strong>{roleDisplayName(profile.role)}</strong> ({firebaseUser.email}). Sign out to switch to an administrator account.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(dashboardPathForRole(profile.role))}
                  className="flex-1 py-1.5 rounded-[8px] bg-surface border border-outline-strong text-navy font-label text-label-md"
                >
                  My Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-3 py-1.5 rounded-[8px] bg-navy text-on-navy font-label text-label-md"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {authError?.message && (
            <div className="p-3 rounded-[8px] bg-error-container text-on-error-container font-body text-body-md flex items-start gap-2">
              <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
              <span>{authError.message}</span>
            </div>
          )}

          {needsEmailSetup && <EmailAuthSetupNotice isAdminPortal />}

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleAdmin()}
            className="w-full py-2.5 px-4 rounded-[8px] bg-navy text-on-navy hover:opacity-95 font-label text-label-lg flex items-center justify-center gap-2.5 disabled:opacity-60"
          >
            <GoogleIcon />
            <span>{busy ? 'Verifying...' : 'Sign In with Google (Admin)'}</span>
          </button>

          <div className="flex items-center gap-3 text-secondary-text font-label text-label-md">
            <div className="flex-1 h-px bg-outline" />
            <span>or sign in with admin credentials</span>
            <div className="flex-1 h-px bg-outline" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Administrator Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@domain.com"
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="flex items-center justify-between">
                <span className="font-label text-label-md text-navy">Password</span>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </span>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-[8px] border border-outline-strong bg-surface pr-10 text-body-md"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-text"
                >
                  <Icon name={showPw ? 'visibility_off' : 'visibility'} className="text-[18px]" />
                </button>
              </div>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg disabled:opacity-60"
            >
              {busy ? 'Verifying...' : 'Secure Login'}
            </button>
          </form>

          <p className="text-center font-body text-label-md text-secondary-text">
            Admin access is limited to verified administrator accounts configured in Firebase. Public registration is disabled.
          </p>
        </div>
      </main>

      <ForgotPasswordModal
        open={forgotOpen}
        initialEmail={email}
        onClose={() => setForgotOpen(false)}
      />
    </div>
  );
};
