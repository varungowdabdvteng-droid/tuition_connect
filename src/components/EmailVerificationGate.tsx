import React, { useState } from 'react';
import { dashboardPathForRole, roleDisplayName, useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import type { UserRole } from '../types';
import { BrandLogo, Icon, StatusBadge } from './UI';

export const EmailVerificationGate: React.FC<{
  expectedRole?: UserRole;
  adminVariant?: boolean;
}> = ({ expectedRole, adminVariant = false }) => {
  const { navigate } = useRouter();
  const { firebaseUser, pendingRole, refreshAuthUser, resendVerificationEmail, signOutUser } = useApp();
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const displayRole = expectedRole ?? pendingRole ?? undefined;

  const handleCheck = async () => {
    setChecking(true);
    setStatus(null);
    const res = await refreshAuthUser();
    setChecking(false);
    if (res.ok && res.role) {
      navigate(dashboardPathForRole(res.role));
      return;
    }
    setStatus({
      ok: false,
      message: res.message || 'Your email is not verified yet. Please click the link in your inbox and try again.',
    });
  };

  const handleResend = async () => {
    setResending(true);
    setStatus(null);
    const res = await resendVerificationEmail();
    setResending(false);
    setStatus({
      ok: res.ok,
      message: res.ok
        ? 'A new verification link has been sent. Check your inbox and spam folder.'
        : res.message || 'Unable to resend the verification email right now.',
    });
  };

  const handleSignOut = async () => {
    await signOutUser();
    navigate(expectedRole === 'admin' ? '/admin-portal' : expectedRole === 'teacher' ? '/teacher-portal' : '/portal');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between">
          <BrandLogo
            adminVariant={adminVariant}
            subtitle={adminVariant ? 'Admin Console' : undefined}
            onClick={() => navigate('/')}
          />
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-label text-label-md text-on-surface-variant hover:text-primary"
          >
            Back to Home
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-md py-xl">
        <div className="max-w-md w-full bg-surface border border-outline rounded-md p-lg lg:p-xl shadow-sm flex flex-col gap-lg text-center">
          <div className="flex flex-col items-center gap-sm">
            <div className="w-12 h-12 rounded-[8px] bg-primary-container text-primary flex items-center justify-center">
              <Icon name="mark_email_unread" className="text-[24px]" />
            </div>
            <h1 className="font-headline text-headline-md text-navy">Verify Your Email</h1>
            {displayRole && (
              <StatusBadge label={`${roleDisplayName(displayRole)} Account`} tone="primary" icon="badge" />
            )}
            <p className="font-body text-body-md text-secondary-text">
              We sent a verification link to{' '}
              <strong className="text-navy">{firebaseUser?.email}</strong>. Open the link in your inbox to activate your account and access your dashboard.
            </p>
          </div>

          {status && (
            <div
              className={`p-3 rounded-[8px] font-body text-body-md text-left flex items-start gap-2 ${
                status.ok
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <Icon name={status.ok ? 'check_circle' : 'info'} className="text-[18px] shrink-0 mt-0.5" />
              <span>{status.message}</span>
            </div>
          )}

          <div className="flex flex-col gap-sm">
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleCheck()}
              className="w-full py-2.5 px-4 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-60"
            >
              {checking ? 'Checking verification...' : "I've Verified — Continue"}
            </button>
            <button
              type="button"
              disabled={resending}
              onClick={() => void handleResend()}
              className="w-full py-2.5 px-4 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg disabled:opacity-60"
            >
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full py-2 rounded-[8px] text-secondary-text hover:text-navy hover:bg-surface-variant font-label text-label-md"
            >
              Sign Out &amp; Use Another Account
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
