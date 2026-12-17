import React from 'react';
import { Icon } from '../components/UI';
import { dashboardPathForRole, useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';

export const TuitionConnectMark: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <rect width="48" height="48" rx="12" fill="#2563EB" />
    <path
      d="M11.5 19C11.5 17.8954 12.3954 17 13.5 17H19.5C21.9853 17 24 19.0147 24 21.5V34C24 32.3431 22.6569 31 21 31H13.5C12.3954 31 11.5 30.1046 11.5 29V19Z"
      stroke="#FFFFFF"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M36.5 19C36.5 17.8954 35.6046 17 34.5 17H28.5C26.0147 17 24 19.0147 24 21.5V34C24 32.3431 25.3431 31 27 31H34.5C35.6046 31 36.5 30.1046 36.5 29V19Z"
      stroke="#FFFFFF"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M16.5 13.5C18.7 11.8 21.25 10.9 24 10.9C26.75 10.9 29.3 11.8 31.5 13.5"
      stroke="#BFDBFE"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M15.8 22.2H19.4M28.6 22.2H32.2M15.8 26.2H19.4M28.6 26.2H32.2"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

const PORTALS = [
  {
    index: '01',
    title: 'Student & Parent Portal',
    description: 'Discover verified tutors, join classes, take tests, or follow a linked child’s progress.',
    to: '/portal',
  },
  {
    index: '02',
    title: 'Teacher Portal',
    description: 'Submit qualifications for review, manage home or online batches, and publish courses.',
    to: '/teacher-portal',
  },
  {
    index: '03',
    title: 'Administrator Portal',
    description: 'Restricted workspace for teacher verification, listing approvals, and platform oversight.',
    to: '/admin-portal',
  },
] as const;

const PILLARS = [
  {
    index: '01',
    title: 'Verified educators',
    detail: 'Qualifications reviewed prior to approval.',
  },
  {
    index: '02',
    title: 'Four learning modes',
    detail: 'Home, local centre, live online, and recorded.',
  },
  {
    index: '03',
    title: 'Shared progress',
    detail: 'Attendance, assignments, and reports in sync.',
  },
] as const;

export const CoverPage: React.FC = () => {
  const { navigate } = useRouter();
  const { firebaseUser, emailVerified, activeRole, pendingRole } = useApp();

  const isSignedInVerified = Boolean(firebaseUser && emailVerified && activeRole);
  const needsVerification = Boolean(firebaseUser && !emailVerified);

  const goToLogin = () => {
    navigate('/portal');
  };

  const primaryAction = () => {
    if (needsVerification) {
      navigate(pendingRole === 'teacher' ? '/teacher-portal' : '/portal');
      return;
    }
    navigate('/portal');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Top Bar */}
      <header className="bg-surface border-b border-outline">
        <div className="max-w-6xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <TuitionConnectMark size={32} />
            <span className="font-title text-title-md text-navy tracking-tight">TuitionConnect</span>
          </button>

          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="font-label text-label-lg text-on-surface-variant hover:text-navy transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => navigate('/find-tuition')}
              className="font-label text-label-lg text-on-surface-variant hover:text-navy transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              Find Tuition
            </button>
            <button
              type="button"
              onClick={() => navigate('/teacher-portal?tab=register')}
              className="font-label text-label-lg text-on-surface-variant hover:text-navy transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              For Teachers
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={
                isSignedInVerified && activeRole
                  ? () => navigate(dashboardPathForRole(activeRole))
                  : goToLogin
              }
              className="inline-flex items-center justify-center px-4 py-2 min-h-[40px] rounded-[8px] bg-navy text-on-navy hover:opacity-90 transition-opacity duration-state-change font-label text-label-lg whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {needsVerification ? 'Verify Email' : isSignedInVerified ? 'Open Dashboard' : 'Login'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Cover Stage */}
      <main className="flex-1 flex items-center">
        <div className="max-w-6xl w-full mx-auto px-md lg:px-xl py-2xl lg:py-3xl grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-center">
          {/* Left Column: Brand Statement & Summary */}
          <section className="lg:col-span-7 flex flex-col items-start gap-lg">
            <TuitionConnectMark size={56} />

            <div className="flex flex-col gap-3">
              <p className="font-label text-label-md text-secondary-text flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Classes 8–12</span>
                <span aria-hidden="true">·</span>
                <span>CBSE, ICSE &amp; Karnataka State Board</span>
                <span aria-hidden="true">·</span>
                <span>Discover. Connect. Teach. Grow.</span>
              </p>

              <h1 className="font-display text-[clamp(2.5rem,4.5vw,3.75rem)] leading-[1.08] tracking-tight font-bold text-navy text-balance">
                TuitionConnect
              </h1>

              <p className="font-headline text-headline-sm lg:text-headline-md text-on-surface-variant font-semibold text-balance max-w-xl">
                One calm workspace for tuition discovery, teaching, and student progress.
              </p>
            </div>

            <p className="font-body text-body-lg text-on-surface-variant leading-relaxed max-w-xl text-pretty">
              TuitionConnect connects students, parents, and verified educators in a single organized
              platform. Browse tutors by class, board, and subject, schedule demo sessions across
              home, centre, or online formats, and keep attendance, tests, and feedback transparent.
            </p>

            <div className="flex flex-wrap items-center gap-md pt-xs">
              <button
                type="button"
                onClick={primaryAction}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change font-label text-label-lg whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>{needsVerification ? 'Verify Email' : 'Get Started'}</span>
                <Icon name="arrow_forward" className="text-[18px]" />
              </button>
              {isSignedInVerified && activeRole ? (
                <button
                  type="button"
                  onClick={() => navigate(dashboardPathForRole(activeRole))}
                  className="inline-flex items-center justify-center px-5 py-3 min-h-[44px] rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant transition-colors duration-state-change font-label text-label-lg whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Open Dashboard
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/home')}
                  className="inline-flex items-center justify-center px-5 py-3 min-h-[44px] rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant transition-colors duration-state-change font-label text-label-lg whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Explore Platform
                </button>
              )}
            </div>

            {/* Editorial Pillars */}
            <div className="w-full pt-lg mt-sm border-t border-outline grid grid-cols-1 sm:grid-cols-3 gap-lg">
              {PILLARS.map((pillar) => (
                <div key={pillar.index} className="flex flex-col gap-1">
                  <span className="font-mono text-mono-sm text-primary tabular-nums">{pillar.index}</span>
                  <h2 className="font-title text-title-md text-navy">{pillar.title}</h2>
                  <p className="font-body text-body-md text-secondary-text">{pillar.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Right Column: Single-Surface Portal Selector (No Images / No Faces) */}
          <aside className="lg:col-span-5 w-full" aria-label="Portal directory">
            <div className="bg-surface border border-outline rounded-md p-lg lg:p-xl flex flex-col gap-md">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-navy">Choose a portal</h2>
                <p className="font-body text-body-md text-secondary-text">
                  Each role has its own dedicated sign-in and dashboard.
                </p>
              </div>

              <div className="divide-y divide-outline border-y border-outline">
                {PORTALS.map((portal) => (
                  <button
                    key={portal.to}
                    type="button"
                    onClick={() => navigate(portal.to)}
                    className="group w-full py-md px-3 flex items-start justify-between gap-md text-left hover:bg-primary-container/50 transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="font-mono text-mono-sm text-secondary-text tabular-nums pt-0.5 shrink-0">
                        {portal.index}
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-navy group-hover:text-primary transition-colors duration-state-change">
                          {portal.title}
                        </p>
                        <p className="font-body text-body-md text-secondary-text mt-0.5">
                          {portal.description}
                        </p>
                      </div>
                    </div>
                    <Icon
                      name="arrow_forward"
                      className="text-[18px] text-secondary-text group-hover:text-primary transition-transform duration-state-change group-hover:translate-x-0.5 mt-0.5 shrink-0"
                    />
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-sm pt-xs">
                <span className="font-body text-body-md text-secondary-text">New to TuitionConnect?</span>
                <button
                  type="button"
                  onClick={() => navigate('/portal?tab=register')}
                  className="font-label text-label-lg text-primary hover:underline whitespace-nowrap shrink-0"
                >
                  Create an account
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-surface border-t border-outline">
        <div className="max-w-6xl mx-auto px-md lg:px-xl py-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-sm font-body text-label-md text-secondary-text">
          <span>TuitionConnect · Built for students, parents, teachers, and administrators.</span>
          <div className="flex items-center gap-md">
            <button
              type="button"
              onClick={() => navigate('/find-tuition')}
              className="hover:text-navy transition-colors duration-state-change whitespace-nowrap"
            >
              Browse Tutors
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="hover:text-navy transition-colors duration-state-change whitespace-nowrap"
            >
              Full Overview
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
