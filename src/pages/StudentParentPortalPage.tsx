import React, { useEffect, useState } from 'react';
import { EmailAuthSetupNotice } from '../components/EmailAuthSetupNotice';
import { EmailVerificationGate } from '../components/EmailVerificationGate';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import { BrandLogo, GoogleIcon, Icon } from '../components/UI';
import {
  dashboardPathForRole,
  portalPathForRole,
  roleDisplayName,
  useApp,
  type AuthResult,
} from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { evaluatePasswordStrength, isValidEmail, isValidInviteCode } from '../utils/validation';

function strengthTextColor(tone: 'neutral' | 'error' | 'warning' | 'success'): string {
  if (tone === 'error') return 'text-error';
  if (tone === 'warning') return 'text-warning';
  if (tone === 'success') return 'text-success';
  return 'text-secondary-text';
}

export const StudentParentPortalPage: React.FC = () => {
  const { navigate, query } = useRouter();
  const {
    firebaseUser,
    emailVerified,
    profile,
    isAdmin,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    signOutUser,
  } = useApp();

  const [role, setRole] = useState<'student' | 'parent'>(
    query.get('role') === 'parent' ? 'parent' : 'student',
  );
  const [tab, setTab] = useState<'login' | 'register'>(
    query.get('tab') === 'register' ? 'register' : 'login',
  );
  const [showPw, setShowPw] = useState(false);
  const [authError, setAuthError] = useState<AuthResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPw, setLoginPw] = useState('');

  const [stu, setStu] = useState({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    className: 'Class 10',
    board: 'CBSE',
    schoolName: '',
    city: '',
    locality: '',
    subjects: '',
    preferredMode: 'Home Tuition',
    agreed: false,
  });

  const [par, setPar] = useState({
    fullName: '',
    relationship: 'Father' as 'Father' | 'Mother' | 'Legal Guardian',
    email: '',
    mobile: '',
    inviteCode: '',
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    const qRole = query.get('role');
    if (qRole === 'parent' || qRole === 'student') setRole(qRole);
    const qTab = query.get('tab');
    if (qTab === 'register' || qTab === 'login') setTab(qTab);
  }, [query]);

  useEffect(() => {
    setAuthError(null);
  }, [role, tab]);

  if (firebaseUser && !emailVerified) {
    return <EmailVerificationGate expectedRole={role} />;
  }

  const stuStrength = evaluatePasswordStrength(stu.password);
  const parStrength = evaluatePasswordStrength(par.password);

  const needsEmailSetup =
    authError?.code === 'auth/operation-not-allowed' ||
    authError?.code === 'auth/configuration-not-found';

  const handleGoogleAuth = async () => {
    setBusy(true);
    setAuthError(null);
    const inviteCode =
      role === 'parent' && par.inviteCode.trim() && isValidInviteCode(par.inviteCode)
        ? par.inviteCode.trim().toUpperCase()
        : undefined;
    const res = await signInWithGoogle(
      role,
      role === 'student'
        ? {
            displayName: stu.fullName.trim() || undefined,
            phone: stu.mobile.trim() || undefined,
            city: stu.city.trim() || 'Shivamogga',
            locality: stu.locality.trim() || undefined,
            className: stu.className,
            board: stu.board,
            schoolName: stu.schoolName.trim() || undefined,
            preferredMode: stu.preferredMode,
            subjectsInterest: stu.subjects.trim() || undefined,
          }
        : {
            displayName: par.fullName.trim() || undefined,
            phone: par.mobile.trim() || undefined,
            relationship: par.relationship,
          },
      undefined,
      inviteCode,
    );
    setBusy(false);
    if (res.ok) {
      if (!res.needsVerification) {
        navigate(role === 'student' ? '/student' : '/parent');
      }
      return;
    }
    if (res.code !== 'auth/popup-closed-by-user' && res.code !== 'auth/cancelled-popup-request') {
      setAuthError(res);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!isValidEmail(loginEmail)) {
      setAuthError({ ok: false, message: 'Please enter a valid email address.' });
      return;
    }
    if (!loginPw) {
      setAuthError({ ok: false, message: 'Please enter your password.' });
      return;
    }
    setBusy(true);
    const res = await signInWithEmail(loginEmail, loginPw, role);
    setBusy(false);
    if (res.ok) {
      setLoginPw('');
      if (!res.needsVerification) {
        navigate(role === 'student' ? '/student' : '/parent');
      }
      return;
    }
    setAuthError(res);
  };

  const handleStudentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (stu.fullName.trim().length < 2) {
      setAuthError({ ok: false, message: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(stu.email)) {
      setAuthError({ ok: false, message: 'Please enter a valid email address.' });
      return;
    }
    if (stu.password.length < 8) {
      setAuthError({ ok: false, message: 'Password must be at least 8 characters long.' });
      return;
    }
    if (stu.password !== stu.confirmPassword) {
      setAuthError({ ok: false, message: 'Passwords do not match.' });
      return;
    }
    if (!stu.agreed) {
      setAuthError({ ok: false, message: 'Please accept the Terms and Conditions to register.' });
      return;
    }
    setBusy(true);
    const res = await registerWithEmail(stu.email, stu.password, 'student', {
      displayName: stu.fullName.trim(),
      phone: stu.mobile.trim(),
      className: stu.className,
      board: stu.board,
      schoolName: stu.schoolName.trim(),
      city: stu.city.trim() || 'Shivamogga',
      locality: stu.locality.trim(),
      subjectsInterest: stu.subjects.trim(),
      preferredMode: stu.preferredMode,
    });
    setBusy(false);
    if (res.ok) {
      setStu((s) => ({ ...s, password: '', confirmPassword: '' }));
      if (!res.needsVerification) {
        navigate('/student');
      }
      return;
    }
    setAuthError(res);
  };

  const handleParentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (par.fullName.trim().length < 2) {
      setAuthError({ ok: false, message: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(par.email)) {
      setAuthError({ ok: false, message: 'Please enter a valid email address.' });
      return;
    }
    if (par.password.length < 8) {
      setAuthError({ ok: false, message: 'Password must be at least 8 characters long.' });
      return;
    }
    if (par.password !== par.confirmPassword) {
      setAuthError({ ok: false, message: 'Passwords do not match.' });
      return;
    }
    const cleanCode = par.inviteCode.trim().toUpperCase();
    if (cleanCode && !isValidInviteCode(cleanCode)) {
      setAuthError({ ok: false, message: 'Student Invite Code must match format TC-STU-XXXX.' });
      return;
    }
    setBusy(true);
    const res = await registerWithEmail(
      par.email,
      par.password,
      'parent',
      {
        displayName: par.fullName.trim(),
        phone: par.mobile.trim(),
        relationship: par.relationship,
      },
      undefined,
      cleanCode || undefined,
    );
    setBusy(false);
    if (res.ok) {
      setPar((p) => ({ ...p, password: '', confirmPassword: '' }));
      if (!res.needsVerification) {
        navigate('/parent');
      }
      return;
    }
    setAuthError(res);
  };

  const signedInRole = isAdmin ? 'admin' : profile?.role;

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Minimal Header */}
      <header className="bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between">
          <BrandLogo onClick={() => navigate('/')} />
          <div className="flex items-center gap-md">
            <button
              type="button"
              onClick={() => navigate('/teacher-portal')}
              className="font-label text-label-md text-on-surface-variant hover:text-primary"
            >
              Teacher Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin-portal')}
              className="font-label text-label-md text-on-surface-variant hover:text-primary"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-md py-xl">
        <div className="max-w-2xl w-full bg-surface border border-outline rounded-md p-lg lg:p-xl shadow-sm flex flex-col gap-lg">
          {/* Common Portal Entry Role Selector */}
          <div className="text-center flex flex-col gap-xs">
            <h1 className="font-headline text-headline-md text-navy">Student &amp; Parent Portal</h1>
            <p className="font-body text-body-md text-secondary-text">
              Choose your role to sign in or create a dedicated account.
            </p>
          </div>

          {firebaseUser && emailVerified && signedInRole && (
            <div className="p-md rounded-[8px] bg-success-container text-on-success-container flex flex-col sm:flex-row sm:items-center justify-between gap-sm">
              <div className="font-body text-body-md">
                <p className="font-label text-label-lg text-navy">
                  Signed in as {roleDisplayName(signedInRole)}
                </p>
                <p>{firebaseUser.email}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(dashboardPathForRole(signedInRole))}
                  className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md"
                >
                  Open Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-3 py-1.5 rounded-[8px] border border-outline-strong bg-surface text-navy font-label text-label-md"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`p-md rounded-md text-left flex items-center gap-3 transition-colors duration-state-change ${
                role === 'student'
                  ? 'border-2 border-primary bg-primary-container'
                  : 'border border-outline bg-surface hover:border-primary'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-[8px] flex items-center justify-center shrink-0 ${
                  role === 'student' ? 'bg-primary text-on-primary' : 'bg-surface-variant text-navy'
                }`}
              >
                <Icon name="person" className="text-[20px]" />
              </div>
              <div>
                <p className="font-title text-title-md text-navy">Continue as Student</p>
                <p className="font-label text-label-md text-on-surface-variant">Classes, tests &amp; tutors</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole('parent')}
              className={`p-md rounded-md text-left flex items-center gap-3 transition-colors duration-state-change ${
                role === 'parent'
                  ? 'border-2 border-primary bg-primary-container'
                  : 'border border-outline bg-surface hover:border-primary'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-[8px] flex items-center justify-center shrink-0 ${
                  role === 'parent' ? 'bg-primary text-on-primary' : 'bg-surface-variant text-navy'
                }`}
              >
                <Icon name="family_restroom" className="text-[20px]" />
              </div>
              <div>
                <p className="font-title text-title-md text-navy">Continue as Parent</p>
                <p className="font-label text-label-md text-secondary-text">Monitor linked child</p>
              </div>
            </button>
          </div>

          {/* Mode Tabs: Login vs Register */}
          <div className="flex border-b border-outline">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`flex-1 py-2.5 border-b-2 font-label text-label-lg ${
                tab === 'login'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-secondary-text hover:text-navy'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`flex-1 py-2.5 border-b-2 font-label text-label-lg ${
                tab === 'register'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-secondary-text hover:text-navy'
              }`}
            >
              Create Account
            </button>
          </div>

          {authError?.message && (
            <div className="p-3 rounded-[8px] bg-error-container text-on-error-container font-body text-body-md flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
                <span>{authError.message}</span>
              </div>
              {authError.wrongPortalRole && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      const target = authError.wrongPortalRole!;
                      setAuthError(null);
                      if (target === 'student' || target === 'parent') {
                        setRole(target);
                        setTab('login');
                      } else {
                        navigate(portalPathForRole(target));
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-surface border border-outline-strong text-navy font-label text-label-md hover:bg-surface-variant"
                  >
                    <span>Go to {roleDisplayName(authError.wrongPortalRole)} Portal</span>
                    <Icon name="arrow_forward" className="text-[16px]" />
                  </button>
                </div>
              )}
            </div>
          )}

          {needsEmailSetup && <EmailAuthSetupNotice />}

          {/* Real Firebase Google Sign-In */}
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleAuth()}
            className="w-full py-2.5 px-4 rounded-[8px] border border-outline-strong bg-surface hover:bg-surface-variant text-navy font-label text-label-lg flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
          >
            <GoogleIcon />
            <span>
              {busy
                ? 'Connecting...'
                : `Continue with Google as ${role === 'student' ? 'Student' : 'Parent'}`}
            </span>
          </button>

          <div className="flex items-center gap-3 text-secondary-text font-label text-label-md">
            <div className="flex-1 h-px bg-outline" />
            <span>or continue with email and password</span>
            <div className="flex-1 h-px bg-outline" />
          </div>

          {/* Login Form */}
          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Email Address</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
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
                    value={loginPw}
                    onChange={(e) => setLoginPw(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-[8px] border border-outline-strong bg-surface pr-10 text-body-md text-on-surface focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-text hover:text-navy"
                  >
                    <Icon name={showPw ? 'visibility_off' : 'visibility'} className="text-[18px]" />
                  </button>
                </div>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change disabled:opacity-60"
              >
                {busy
                  ? 'Signing in...'
                  : role === 'student'
                    ? 'Sign In to Student Dashboard'
                    : 'Sign In to Parent Dashboard'}
              </button>
            </form>
          )}

          {/* Student Registration Form */}
          {tab === 'register' && role === 'student' && (
            <form onSubmit={handleStudentRegister} className="flex flex-col gap-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Full Name</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    value={stu.fullName}
                    onChange={(e) => setStu((s) => ({ ...s, fullName: e.target.value }))}
                    placeholder="Enter full name"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Mobile Number</span>
                  <input
                    type="tel"
                    required
                    maxLength={30}
                    autoComplete="tel"
                    value={stu.mobile}
                    onChange={(e) => setStu((s) => ({ ...s, mobile: e.target.value }))}
                    placeholder="+91 98450 00000"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Email Address</span>
                <input
                  type="email"
                  required
                  maxLength={160}
                  autoComplete="email"
                  value={stu.email}
                  onChange={(e) => setStu((s) => ({ ...s, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Password</span>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={stu.password}
                      onChange={(e) => setStu((s) => ({ ...s, password: e.target.value }))}
                      placeholder="Minimum 8 characters"
                      className="w-full rounded-[8px] border border-outline-strong bg-surface pr-10 text-body-md text-on-surface focus:border-primary"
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
                  <span className={`font-label text-label-md ${strengthTextColor(stuStrength.tone)}`}>
                    {stuStrength.label}
                  </span>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Confirm Password</span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={stu.confirmPassword}
                    onChange={(e) => setStu((s) => ({ ...s, confirmPassword: e.target.value }))}
                    placeholder="Re-enter password"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Class</span>
                  <select
                    value={stu.className}
                    onChange={(e) => setStu((s) => ({ ...s, className: e.target.value }))}
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  >
                    {['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Education Board</span>
                  <select
                    value={stu.board}
                    onChange={(e) => setStu((s) => ({ ...s, board: e.target.value }))}
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  >
                    <option>CBSE</option>
                    <option>ICSE</option>
                    <option>Karnataka State Board</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">School Name (Optional)</span>
                  <input
                    type="text"
                    maxLength={140}
                    value={stu.schoolName}
                    onChange={(e) => setStu((s) => ({ ...s, schoolName: e.target.value }))}
                    placeholder="School name"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">City</span>
                  <input
                    type="text"
                    maxLength={80}
                    value={stu.city}
                    onChange={(e) => setStu((s) => ({ ...s, city: e.target.value }))}
                    placeholder="City"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Locality</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={stu.locality}
                    onChange={(e) => setStu((s) => ({ ...s, locality: e.target.value }))}
                    placeholder="Locality"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Subjects of Interest</span>
                  <input
                    type="text"
                    maxLength={200}
                    value={stu.subjects}
                    onChange={(e) => setStu((s) => ({ ...s, subjects: e.target.value }))}
                    placeholder="Mathematics, Science"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Preferred Teaching Mode</span>
                  <select
                    value={stu.preferredMode}
                    onChange={(e) => setStu((s) => ({ ...s, preferredMode: e.target.value }))}
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  >
                    <option>Home Tuition</option>
                    <option>Tuition Centre</option>
                    <option>Live Online</option>
                    <option>Recorded Course</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center gap-2 text-body-md text-on-surface-variant">
                <input
                  type="checkbox"
                  checked={stu.agreed}
                  onChange={(e) => setStu((s) => ({ ...s, agreed: e.target.checked }))}
                  className="rounded border-outline-strong text-primary"
                />
                <span>I agree to the TuitionConnect Terms and Conditions</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-60"
              >
                {busy ? 'Creating account...' : 'Register as Student'}
              </button>
            </form>
          )}

          {/* Parent Registration Form */}
          {tab === 'register' && role === 'parent' && (
            <form onSubmit={handleParentRegister} className="flex flex-col gap-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Parent Full Name</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    value={par.fullName}
                    onChange={(e) => setPar((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Enter full name"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Relationship with Student</span>
                  <select
                    value={par.relationship}
                    onChange={(e) =>
                      setPar((p) => ({
                        ...p,
                        relationship: e.target.value as 'Father' | 'Mother' | 'Legal Guardian',
                      }))
                    }
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  >
                    <option>Father</option>
                    <option>Mother</option>
                    <option>Legal Guardian</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Email Address</span>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    autoComplete="email"
                    value={par.email}
                    onChange={(e) => setPar((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Mobile Number</span>
                  <input
                    type="tel"
                    required
                    maxLength={30}
                    autoComplete="tel"
                    value={par.mobile}
                    onChange={(e) => setPar((p) => ({ ...p, mobile: e.target.value }))}
                    placeholder="+91 98450 00000"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
              </div>
              <div className="p-md rounded-[8px] bg-primary-container border border-outline flex flex-col gap-sm">
                <div className="flex items-center gap-2 text-navy font-label text-label-lg">
                  <Icon name="link" className="text-[18px] text-primary" />
                  <span>Secure Student Linking (Optional)</span>
                </div>
                <p className="font-body text-body-md text-on-primary-container">
                  Enter your child&apos;s Student Invite Code to request linking. Student approval is required before records are shared.
                </p>
                <input
                  type="text"
                  maxLength={24}
                  value={par.inviteCode}
                  onChange={(e) => setPar((p) => ({ ...p, inviteCode: e.target.value.toUpperCase() }))}
                  placeholder="e.g. TC-STU-8492"
                  className="rounded-[8px] border border-outline-strong bg-surface font-mono text-mono-sm text-navy focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Password</span>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={par.password}
                      onChange={(e) => setPar((p) => ({ ...p, password: e.target.value }))}
                      placeholder="Minimum 8 characters"
                      className="w-full rounded-[8px] border border-outline-strong bg-surface pr-10 text-body-md text-on-surface focus:border-primary"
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
                  <span className={`font-label text-label-md ${strengthTextColor(parStrength.tone)}`}>
                    {parStrength.label}
                  </span>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Confirm Password</span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={par.confirmPassword}
                    onChange={(e) => setPar((p) => ({ ...p, confirmPassword: e.target.value }))}
                    placeholder="Re-enter password"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-60"
              >
                {busy ? 'Creating account...' : 'Register as Parent'}
              </button>
            </form>
          )}
        </div>
      </main>

      <ForgotPasswordModal
        open={forgotOpen}
        initialEmail={loginEmail}
        onClose={() => setForgotOpen(false)}
      />
    </div>
  );
};
