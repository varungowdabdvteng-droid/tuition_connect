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
  type TeacherRegistrationDraft,
} from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import type { EducationBoard, TeachingMode } from '../types';
import { evaluatePasswordStrength, isValidEmail } from '../utils/validation';

const ALL_MODES: TeachingMode[] = ['Home Tuition', 'Tuition Centre', 'Live Online', 'Recorded Course'];
const ALL_BOARDS: EducationBoard[] = ['CBSE', 'ICSE', 'Karnataka State Board'];
const ALL_CLASSES = ['8', '9', '10', '11', '12'];

function strengthTextColor(tone: 'neutral' | 'error' | 'warning' | 'success'): string {
  if (tone === 'error') return 'text-error';
  if (tone === 'warning') return 'text-warning';
  if (tone === 'success') return 'text-success';
  return 'text-secondary-text';
}

export const TeacherPortalPage: React.FC = () => {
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
    taxonomy,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'register'>(
    query.get('tab') === 'register' ? 'register' : 'login',
  );
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<AuthResult | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPw, setLoginPw] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    qualification: '',
    experienceYears: '3',
    subjects: ['Mathematics'] as string[],
    classes: ['9', '10'] as string[],
    boards: ['CBSE'] as EducationBoard[],
    modes: ['Live Online'] as TeachingMode[],
    city: 'Shivamogga',
    locality: '',
    monthlyFee: '2000',
    availability: '4 PM – 8 PM',
    bio: '',
    teachingDescription: '',
    documentName: 'Qualification_Certificate.pdf',
  });

  useEffect(() => {
    const qTab = query.get('tab');
    if (qTab === 'register' || qTab === 'login') setTab(qTab);
  }, [query]);

  useEffect(() => {
    setAuthError(null);
  }, [tab]);

  if (firebaseUser && !emailVerified) {
    return <EmailVerificationGate expectedRole="teacher" />;
  }

  const toggleItem = <T extends string>(list: T[], item: T): T[] =>
    list.includes(item) ? (list.length > 1 ? list.filter((i) => i !== item) : list) : [...list, item];

  const pwStrength = evaluatePasswordStrength(form.password);
  const needsEmailSetup =
    authError?.code === 'auth/operation-not-allowed' ||
    authError?.code === 'auth/configuration-not-found';

  const buildTeacherDraft = (): TeacherRegistrationDraft | undefined => {
    if (form.name.trim().length < 2 || form.qualification.trim().length < 2 || form.city.trim().length < 2) {
      return undefined;
    }
    return {
      name: form.name.trim(),
      qualification: form.qualification.trim(),
      experienceYears: Number(form.experienceYears) || 0,
      subjects: form.subjects,
      classes: form.classes,
      boards: form.boards,
      modes: form.modes,
      city: form.city.trim(),
      monthlyFee: Number(form.monthlyFee) || 1500,
      availability: form.availability.trim(),
      bio: form.bio.trim() || `${form.qualification.trim()} educator teaching ${form.subjects.join(', ')}.`,
      teachingDescription:
        form.teachingDescription.trim() ||
        'Structured chapter-wise sessions with weekly practice and parent progress updates.',
      documentName: form.documentName,
    };
  };

  const handleGoogle = async () => {
    setBusy(true);
    setAuthError(null);
    const draft = tab === 'register' ? buildTeacherDraft() : undefined;
    const res = await signInWithGoogle(
      'teacher',
      {
        displayName: form.name.trim() || undefined,
        phone: form.mobile.trim() || undefined,
        city: form.city,
        locality: form.locality.trim() || undefined,
      },
      draft,
    );
    setBusy(false);
    if (res.ok) {
      if (!res.needsVerification) {
        navigate(draft ? '/teacher?section=verification' : '/teacher');
      }
      return;
    }
    if (res.code !== 'auth/popup-closed-by-user' && res.code !== 'auth/cancelled-popup-request') {
      setAuthError(res);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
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
    const res = await signInWithEmail(loginEmail, loginPw, 'teacher');
    setBusy(false);
    if (res.ok) {
      setLoginPw('');
      if (!res.needsVerification) {
        navigate('/teacher');
      }
      return;
    }
    setAuthError(res);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (form.name.trim().length < 2) {
      setAuthError({ ok: false, message: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(form.email)) {
      setAuthError({ ok: false, message: 'Please enter a valid email address.' });
      return;
    }
    if (form.qualification.trim().length < 2) {
      setAuthError({ ok: false, message: 'Please enter your qualification.' });
      return;
    }
    if (form.password.length < 8) {
      setAuthError({ ok: false, message: 'Password must be at least 8 characters long.' });
      return;
    }
    if (form.password !== form.confirmPassword) {
      setAuthError({ ok: false, message: 'Passwords do not match.' });
      return;
    }
    const draft = buildTeacherDraft();
    setBusy(true);
    const res = await registerWithEmail(
      form.email,
      form.password,
      'teacher',
      {
        displayName: form.name.trim(),
        phone: form.mobile.trim(),
        city: form.city,
        locality: form.locality.trim(),
      },
      draft,
    );
    setBusy(false);
    if (res.ok) {
      setForm((f) => ({ ...f, password: '', confirmPassword: '' }));
      if (!res.needsVerification) {
        navigate('/teacher?section=verification');
      }
      return;
    }
    setAuthError(res);
  };

  const signedInRole = isAdmin ? 'admin' : profile?.role;

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between">
          <BrandLogo subtitle="Teacher Portal" onClick={() => navigate('/')} />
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
              onClick={() => navigate('/admin-portal')}
              className="font-label text-label-md text-on-surface-variant hover:text-primary"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-md py-xl">
        <div className="max-w-3xl w-full bg-surface border border-outline rounded-md p-lg lg:p-xl shadow-sm flex flex-col gap-lg">
          <div className="text-center flex flex-col gap-xs">
            <h1 className="font-headline text-headline-md text-navy">Teacher Portal</h1>
            <p className="font-body text-body-md text-secondary-text">
              List home tuition, centre-based batches, live online classes, and recorded courses from one workspace.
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

          <div className="flex border-b border-outline">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`flex-1 py-2.5 border-b-2 font-label text-label-lg ${
                tab === 'login' ? 'border-primary text-primary' : 'border-transparent text-secondary-text hover:text-navy'
              }`}
            >
              Teacher Sign In
            </button>
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`flex-1 py-2.5 border-b-2 font-label text-label-lg ${
                tab === 'register' ? 'border-primary text-primary' : 'border-transparent text-secondary-text hover:text-navy'
              }`}
            >
              Apply as a Teacher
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
                    onClick={() => navigate(portalPathForRole(authError.wrongPortalRole!))}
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

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogle()}
            className="w-full py-2.5 px-4 rounded-[8px] border border-outline-strong bg-surface hover:bg-surface-variant text-navy font-label text-label-lg flex items-center justify-center gap-2.5 disabled:opacity-60"
          >
            <GoogleIcon />
            <span>{busy ? 'Connecting...' : 'Continue with Google as Teacher'}</span>
          </button>

          <div className="flex items-center gap-3 text-secondary-text font-label text-label-md">
            <div className="flex-1 h-px bg-outline" />
            <span>or continue with email and password</span>
            <div className="flex-1 h-px bg-outline" />
          </div>

          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="flex flex-col gap-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Email Address</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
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
                    value={loginPw}
                    onChange={(e) => setLoginPw(e.target.value)}
                    placeholder="Enter password"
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
                className="w-full py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-60"
              >
                {busy ? 'Signing in...' : 'Sign In to Teacher Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="flex flex-col gap-md">
              <div className="p-md rounded-[8px] bg-warning-container border border-outline flex items-start gap-3">
                <Icon name="verified_user" className="text-[20px] text-warning shrink-0 mt-0.5" />
                <div className="font-body text-body-md text-on-warning-container">
                  <strong className="font-label text-label-lg block">Verification Required</strong>
                  After verifying your email address, your educator profile starts as <strong>Pending</strong> until an administrator reviews your qualification details.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Full Name</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Enter full name"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Email</span>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Mobile Number</span>
                  <input
                    type="tel"
                    required
                    maxLength={30}
                    autoComplete="tel"
                    value={form.mobile}
                    onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                    placeholder="+91 98450 00000"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  />
                </label>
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
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="Minimum 8 characters"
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
                  <span className={`font-label text-label-md ${strengthTextColor(pwStrength.tone)}`}>
                    {pwStrength.label}
                  </span>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Confirm Password</span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                    placeholder="Re-enter password"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Qualification</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={140}
                    value={form.qualification}
                    onChange={(e) => setForm((f) => ({ ...f, qualification: e.target.value }))}
                    placeholder="M.Sc. Mathematics, B.Ed"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Experience (Years)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    required
                    value={form.experienceYears}
                    onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))}
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Monthly Fee (₹)</span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    required
                    value={form.monthlyFee}
                    onChange={(e) => setForm((f) => ({ ...f, monthlyFee: e.target.value }))}
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md tabular-nums"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-label text-label-md text-navy">Subjects Taught</span>
                <div className="flex flex-wrap gap-1.5">
                  {taxonomy.subjects.map((sub) => {
                    const active = form.subjects.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, subjects: toggleItem(f.subjects, sub) }))}
                        className={`px-3 py-1 rounded-full border font-label text-label-md ${
                          active ? 'border-primary bg-primary-container text-primary' : 'border-outline bg-surface text-on-surface-variant'
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-navy">Classes</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_CLASSES.map((c) => {
                      const active = form.classes.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, classes: toggleItem(f.classes, c) }))}
                          className={`px-2.5 py-1 rounded-[8px] border font-label text-label-md ${
                            active ? 'border-primary bg-primary-container text-primary' : 'border-outline bg-surface text-on-surface-variant'
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-navy">Education Boards</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_BOARDS.map((b) => {
                      const active = form.boards.includes(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, boards: toggleItem(f.boards, b) }))}
                          className={`px-2.5 py-1 rounded-[8px] border font-label text-label-md ${
                            active ? 'border-primary bg-primary-container text-primary' : 'border-outline bg-surface text-on-surface-variant'
                          }`}
                        >
                          {b === 'Karnataka State Board' ? 'State Board' : b}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-navy">Teaching Modes</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_MODES.map((m) => {
                      const active = form.modes.includes(m);
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, modes: toggleItem(f.modes, m) }))}
                          className={`px-2.5 py-1 rounded-[8px] border font-label text-label-md ${
                            active ? 'border-primary bg-primary-container text-primary' : 'border-outline bg-surface text-on-surface-variant'
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">City</span>
                  <select
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  >
                    {taxonomy.cities.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Locality (Private)</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.locality}
                    onChange={(e) => setForm((f) => ({ ...f, locality: e.target.value }))}
                    placeholder="Never shown publicly"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy">Availability</span>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.availability}
                    onChange={(e) => setForm((f) => ({ ...f, availability: e.target.value }))}
                    placeholder="4 PM – 8 PM"
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Short Bio &amp; Teaching Description</span>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={form.teachingDescription}
                  onChange={(e) => setForm((f) => ({ ...f, teachingDescription: e.target.value }))}
                  placeholder="Describe your teaching approach, exam preparation methodology, and parent update cadence..."
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Qualification Document Reference (PDF)</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setForm((f) => ({ ...f, documentName: file.name }));
                  }}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md p-2"
                />
                <span className="font-label text-label-md text-secondary-text">
                  Selected: {form.documentName} (filename recorded with your application; file is not uploaded)
                </span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-60"
              >
                {busy ? 'Submitting application...' : 'Submit Teacher Application for Verification'}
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
