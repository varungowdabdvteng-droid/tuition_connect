import React from 'react';
import { FIREBASE_AUTH_PROVIDERS_URL } from '../context/AppContext';
import { Icon } from './UI';

export const EmailAuthSetupNotice: React.FC<{ isAdminPortal?: boolean }> = ({
  isAdminPortal = false,
}) => (
  <div className="p-md rounded-[8px] bg-warning-container border border-outline flex flex-col gap-2 text-on-warning-container">
    <div className="flex items-start gap-2">
      <Icon name="settings" className="text-[18px] text-warning shrink-0 mt-0.5" />
      <div className="font-body text-body-md">
        <p className="font-label text-label-lg text-navy">Enable Email/Password in Firebase Console</p>
        <p className="mt-0.5">
          Only Google Sign-In is turned on by default. To use email and password credentials:
        </p>
        <ol className="list-decimal list-inside mt-1.5 flex flex-col gap-1">
          <li>Open your Firebase project&apos;s Authentication Sign-in method page.</li>
          <li>
            Select <strong>Email/Password</strong>, turn <strong>Enable</strong> on, and click{' '}
            <strong>Save</strong>.
          </li>
          {isAdminPortal && (
            <li>
              Add your administrator account under <strong>Authentication → Users</strong> (or use{' '}
              <strong>Sign In with Google</strong> above right now).
            </li>
          )}
        </ol>
        <a
          href={FIREBASE_AUTH_PROVIDERS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 mt-2 font-label text-label-md text-primary hover:underline"
        >
          <span>Open Firebase Authentication Providers</span>
          <Icon name="open_in_new" className="text-[15px]" />
        </a>
      </div>
    </div>
  </div>
);
