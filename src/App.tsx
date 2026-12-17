import React, { useEffect } from 'react';
import { EmailVerificationGate } from './components/EmailVerificationGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo, Icon, ToastContainer } from './components/UI';
import {
  AppProvider,
  dashboardPathForRole,
  portalPathForRole,
  roleDisplayName,
  useApp,
} from './context/AppContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminPortalPage } from './pages/AdminPortalPage';
import { CompareTeachersPage } from './pages/CompareTeachersPage';
import { CoverPage } from './pages/CoverPage';
import { FindTuitionPage } from './pages/FindTuitionPage';
import { HomePage } from './pages/HomePage';
import ParentDashboardPage from './pages/ParentDashboardPage';
import StudentDashboardPage from './pages/StudentDashboardPage';
import { StudentParentPortalPage } from './pages/StudentParentPortalPage';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage';
import { TeacherDetailsPage } from './pages/TeacherDetailsPage';
import { TeacherPortalPage } from './pages/TeacherPortalPage';
import type { UserRole } from './types';

const SessionLoadingScreen: React.FC = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-background text-on-background px-md">
    <div className="bg-surface border border-outline rounded-md p-xl shadow-sm flex flex-col items-center gap-md max-w-sm w-full text-center">
      <BrandLogo />
      <p className="font-body text-body-md text-secondary-text">Checking your session...</p>
    </div>
  </div>
);

const RedirectToPortal: React.FC<{ role: UserRole }> = ({ role }) => {
  const { navigate } = useRouter();
  useEffect(() => {
    navigate(portalPathForRole(role));
  }, [navigate, role]);

  if (role === 'admin') return <AdminPortalPage />;
  if (role === 'teacher') return <TeacherPortalPage />;
  return <StudentParentPortalPage />;
};

const AccessRestrictedScreen: React.FC<{
  requiredRole: UserRole;
  actualRole: UserRole | null;
}> = ({ requiredRole, actualRole }) => {
  const { navigate } = useRouter();
  const { signOutUser, firebaseUser } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between">
          <BrandLogo adminVariant={requiredRole === 'admin'} onClick={() => navigate('/')} />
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
        <div className="max-w-md w-full bg-surface border border-outline rounded-md p-lg lg:p-xl shadow-sm flex flex-col items-center text-center gap-md">
          <div className="w-12 h-12 rounded-[8px] bg-error-container text-error flex items-center justify-center">
            <Icon name="lock" className="text-[24px]" />
          </div>
          <h1 className="font-headline text-headline-md text-navy">
            {requiredRole === 'admin' ? 'Administrator Access Required' : 'Wrong Portal for This Account'}
          </h1>
          <p className="font-body text-body-md text-secondary-text">
            {requiredRole === 'admin'
              ? `The signed-in account (${firebaseUser?.email}) does not have administrator privileges.`
              : actualRole
                ? `You are signed in as a ${roleDisplayName(actualRole)} (${firebaseUser?.email}). This page is reserved for ${roleDisplayName(requiredRole)} accounts.`
                : `Your account does not have access to the ${roleDisplayName(requiredRole)} dashboard.`}
          </p>
          <div className="w-full flex flex-col gap-sm pt-xs">
            {actualRole && actualRole !== requiredRole && (
              <button
                type="button"
                onClick={() => navigate(dashboardPathForRole(actualRole))}
                className="w-full py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                Open {roleDisplayName(actualRole)} Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await signOutUser();
                navigate(portalPathForRole(requiredRole));
              }}
              className="w-full py-2.5 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg"
            >
              Sign Out &amp; Switch Account
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

const RequireRole: React.FC<{ role: UserRole; children: React.ReactNode }> = ({ role, children }) => {
  const { authReady, firebaseUser, emailVerified, loadingCloud, profile, isAdmin } = useApp();

  if (!authReady) return <SessionLoadingScreen />;
  if (!firebaseUser) return <RedirectToPortal role={role} />;
  if (!emailVerified) return <EmailVerificationGate expectedRole={role} adminVariant={role === 'admin'} />;
  if (loadingCloud && !profile && role !== 'admin') return <SessionLoadingScreen />;

  if (role === 'admin') {
    if (!isAdmin) {
      return <AccessRestrictedScreen requiredRole="admin" actualRole={profile?.role ?? null} />;
    }
    return <>{children}</>;
  }

  if (profile && profile.role !== role) {
    return (
      <AccessRestrictedScreen
        requiredRole={role}
        actualRole={isAdmin ? 'admin' : profile.role}
      />
    );
  }

  if (!profile) return <SessionLoadingScreen />;
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { path } = useRouter();
  const { toasts, dismissToast } = useApp();

  const teacherMatch = path.match(/^\/teachers\/([^/]+)$/);

  let page: React.ReactNode;
  if (path === '/' || path === '') {
    page = <CoverPage />;
  } else if (path === '/home') {
    page = <HomePage />;
  } else if (path === '/find-tuition') {
    page = <FindTuitionPage />;
  } else if (teacherMatch) {
    page = <TeacherDetailsPage teacherId={decodeURIComponent(teacherMatch[1])} />;
  } else if (path === '/compare') {
    page = <CompareTeachersPage />;
  } else if (path === '/portal') {
    page = <StudentParentPortalPage />;
  } else if (path === '/teacher-portal') {
    page = <TeacherPortalPage />;
  } else if (path === '/admin-portal') {
    page = <AdminPortalPage />;
  } else if (path === '/student') {
    page = (
      <RequireRole role="student">
        <StudentDashboardPage />
      </RequireRole>
    );
  } else if (path === '/parent') {
    page = (
      <RequireRole role="parent">
        <ParentDashboardPage />
      </RequireRole>
    );
  } else if (path === '/teacher') {
    page = (
      <RequireRole role="teacher">
        <TeacherDashboardPage />
      </RequireRole>
    );
  } else if (path === '/admin') {
    page = (
      <RequireRole role="admin">
        <AdminDashboardPage />
      </RequireRole>
    );
  } else {
    page = <CoverPage />;
  }

  return (
    <>
      {page}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <RouterProvider>
        <AppProvider>
          <AppRoutes />
        </AppProvider>
      </RouterProvider>
    </ErrorBoundary>
  );
}
