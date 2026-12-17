import React from 'react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuota: boolean;
  isPermission: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isQuota: false, isPermission: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error.message || 'An unexpected error occurred.';
    let readable = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        readable = `${parsed.error}${parsed.path ? ` (${parsed.operationType} on ${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error string
    }
    return {
      hasError: true,
      message: readable,
      isQuota: readable.toLowerCase().includes('quota exceeded') || readable.includes('RESOURCE_EXHAUSTED'),
      isPermission: readable.toLowerCase().includes('permission'),
    };
  }

  componentDidCatch(error: Error) {
    console.error('TuitionConnect ErrorBoundary caught:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '', isQuota: false, isPermission: false });
    window.location.hash = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-md">
        <div className="max-w-lg w-full bg-surface border border-outline rounded-md p-xl shadow-sm flex flex-col gap-md">
          <div className="w-11 h-11 rounded-[8px] bg-error-container text-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              error
            </span>
          </div>
          <div>
            <h1 className="font-headline text-headline-sm text-navy">
              {this.state.isQuota
                ? 'Database Usage Quota Reached'
                : this.state.isPermission
                  ? 'Access Permission Required'
                  : 'Something went wrong'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              {this.state.isQuota
                ? 'The free daily Firestore quota has been reached. It resets at midnight Pacific time.'
                : this.state.isPermission
                  ? 'You do not have permission to perform that action with the current account.'
                  : 'We encountered an unexpected issue while rendering this screen.'}
            </p>
          </div>
          <div className="p-3 rounded-[8px] bg-surface-variant border border-outline font-mono text-mono-sm text-navy break-words">
            {this.state.message}
          </div>
          {this.state.isQuota && (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noreferrer"
              className="font-label text-label-md text-primary hover:underline"
            >
              Open Firestore database quota settings
            </a>
          )}
          <div className="flex items-center gap-sm pt-sm">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
            >
              Return to Homepage
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg"
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
