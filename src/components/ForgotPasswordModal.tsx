import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { isValidEmail } from '../utils/validation';
import { EmailAuthSetupNotice } from './EmailAuthSetupNotice';
import { Icon, Modal } from './UI';

export const ForgotPasswordModal: React.FC<{
  open: boolean;
  initialEmail?: string;
  onClose: () => void;
}> = ({ open, initialEmail = '', onClose }) => {
  const { sendPasswordReset } = useApp();
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; code?: string; message: string } | null>(null);

  useEffect(() => {
    if (open) {
      setEmail(initialEmail);
      setFeedback(null);
    }
  }, [open, initialEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!isValidEmail(email)) {
      setFeedback({ ok: false, message: 'Please enter a valid email address.' });
      return;
    }
    setBusy(true);
    const res = await sendPasswordReset(email);
    setBusy(false);
    setFeedback({
      ok: res.ok,
      code: res.code,
      message: res.message || (res.ok ? 'Reset link sent.' : 'Unable to send reset email.'),
    });
  };

  const needsSetup =
    feedback?.code === 'auth/operation-not-allowed' || feedback?.code === 'auth/configuration-not-found';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reset Password"
      subtitle="Enter the email address registered with your TuitionConnect account."
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        {feedback && (
          <div
            className={`p-3 rounded-[8px] font-body text-body-md flex items-start gap-2 ${
              feedback.ok
                ? 'bg-success-container text-on-success-container'
                : 'bg-error-container text-on-error-container'
            }`}
          >
            <Icon name={feedback.ok ? 'check_circle' : 'error'} className="text-[18px] shrink-0 mt-0.5" />
            <span>{feedback.message}</span>
          </div>
        )}

        {needsSetup && <EmailAuthSetupNotice />}

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-navy">Email Address</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
          />
        </label>

        <div className="flex items-center justify-end gap-sm pt-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-60"
          >
            {busy ? 'Sending...' : 'Send Reset Link'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
