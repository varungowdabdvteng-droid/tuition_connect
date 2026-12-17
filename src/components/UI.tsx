import React, { useState } from 'react';
import type { ToastMessage } from '../types';
import { getInitials } from '../utils/validation';

export const Icon: React.FC<{ name: string; className?: string; filled?: boolean }> = ({
  name,
  className = 'text-[20px]',
  filled = false,
}) => (
  <span
    className={`material-symbols-outlined ${filled ? 'filled' : ''} ${className}`}
    aria-hidden="true"
  >
    {name}
  </span>
);

export const BrandLogo: React.FC<{
  subtitle?: string;
  adminVariant?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md';
}> = ({ subtitle, adminVariant = false, onClick, size = 'md' }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-2.5 shrink-0 text-left focus:outline-none"
  >
    <div
      className={`${
        size === 'sm' ? 'w-8 h-8' : 'w-9 h-9'
      } rounded-[8px] flex items-center justify-center shrink-0 ${
        adminVariant ? 'bg-navy text-on-navy' : 'bg-primary text-on-primary'
      }`}
    >
      <Icon
        name={adminVariant ? 'admin_panel_settings' : 'school'}
        className={size === 'sm' ? 'text-[18px]' : 'text-[20px]'}
      />
    </div>
    <div className="flex flex-col">
      <span className="font-title text-title-md text-navy leading-tight whitespace-nowrap">
        TuitionConnect
      </span>
      {subtitle && (
        <span className="font-label text-label-md text-secondary-text hidden sm:block whitespace-nowrap">
          {subtitle}
        </span>
      )}
    </div>
  </button>
);

export const Avatar: React.FC<{
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'primary' | 'navy';
}> = ({ src, name, size = 'md', tone = 'primary' }) => {
  const [failed, setFailed] = useState(false);
  const dims =
    size === 'sm'
      ? 'w-9 h-9 text-label-lg'
      : size === 'md'
        ? 'w-10 h-10 text-label-lg'
        : size === 'lg'
          ? 'w-14 h-14 text-headline-sm'
          : 'w-16 h-16 text-headline-sm';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dims} rounded-full object-cover border border-outline shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dims} rounded-full flex items-center justify-center font-headline shrink-0 ${
        tone === 'navy'
          ? 'bg-navy text-on-navy'
          : 'bg-primary-container text-primary border border-outline'
      }`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
};

export const ResilientImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}> = ({ src, alt, className = '', fallbackTitle = 'TuitionConnect' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br from-primary-container via-surface-variant to-primary/15 flex flex-col items-center justify-center gap-3 text-navy ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-16 h-16 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-sm">
          <Icon name="school" className="text-[32px]" />
        </div>
        <p className="font-title text-title-md text-navy">{fallbackTitle}</p>
        <p className="font-body text-body-md text-on-surface-variant px-4 text-center">{alt}</p>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export type BadgeTone = 'success' | 'warning' | 'error' | 'primary' | 'neutral';

export const StatusBadge: React.FC<{
  label: string;
  tone?: BadgeTone;
  icon?: string;
}> = ({ label, tone = 'neutral', icon }) => {
  const styles: Record<BadgeTone, string> = {
    success: 'bg-success-container text-on-success-container',
    warning: 'bg-warning-container text-on-warning-container',
    error: 'bg-error-container text-on-error-container',
    primary: 'bg-primary-container text-on-primary-container',
    neutral: 'bg-surface-variant text-on-surface-variant',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-md whitespace-nowrap shrink-0 ${styles[tone]}`}
    >
      {icon && <Icon name={icon} className="text-[14px]" />}
      <span>{label}</span>
    </span>
  );
};

export function toneForStatus(status: string): { tone: BadgeTone; icon?: string } {
  switch (status) {
    case 'Verified':
      return { tone: 'success', icon: 'verified' };
    case 'Approved':
    case 'Confirmed':
    case 'Completed':
    case 'Present':
    case 'Published':
    case 'Evaluated':
    case 'Resolved':
    case 'Active':
      return { tone: 'success' };
    case 'Accepted':
    case 'Submitted':
    case 'In Review':
    case 'In Progress':
    case 'Live Online':
      return { tone: 'primary' };
    case 'Pending':
    case 'Pending Approval':
    case 'Under Review':
    case 'Verification Pending':
    case 'Correction Required':
    case 'Late':
      return { tone: 'warning', icon: status === 'Verification Pending' ? 'schedule' : undefined };
    case 'Rejected':
    case 'Cancelled':
    case 'Suspended':
    case 'Absent':
    case 'Open':
    case 'Hidden':
      return { tone: 'error' };
    default:
      return { tone: 'neutral' };
  }
}

export const ProgressBar: React.FC<{ value: number; tone?: 'primary' | 'success'; height?: 'sm' | 'md' }> = ({
  value,
  tone = 'primary',
  height = 'sm',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`w-full ${height === 'sm' ? 'h-2.5' : 'h-3'} rounded-full bg-surface-variant overflow-hidden`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${
          tone === 'success' ? 'bg-success' : 'bg-primary'
        }`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'md', children }) => {
  if (!open) return null;
  const widthClass =
    maxWidth === 'sm'
      ? 'max-w-sm'
      : maxWidth === 'md'
        ? 'max-w-md'
        : maxWidth === 'lg'
          ? 'max-w-xl'
          : 'max-w-3xl';
  return (
    <div
      className="fixed inset-0 z-50 bg-navy/50 flex items-center justify-center p-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-surface border border-outline rounded-md ${widthClass} w-full p-lg shadow-lg flex flex-col gap-md my-auto max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between gap-sm">
          <div>
            <h3 className="font-headline text-headline-sm text-navy">{title}</h3>
            {subtitle && (
              <p className="font-body text-body-md text-secondary-text mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-[8px] hover:bg-surface-variant flex items-center justify-center text-secondary-text shrink-0"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}> = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', destructive = false }) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth="sm">
    <p className="font-body text-body-md text-on-surface-variant">{message}</p>
    <div className="flex items-center justify-end gap-sm pt-sm">
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          onConfirm();
          onClose();
        }}
        className={`px-4 py-2 rounded-[8px] font-label text-label-lg ${
          destructive
            ? 'bg-error text-on-error hover:opacity-90'
            : 'bg-primary text-on-primary hover:bg-primary-hover'
        }`}
      >
        {confirmLabel}
      </button>
    </div>
  </Modal>
);

export const EmptyState: React.FC<{
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="bg-surface border border-outline rounded-md p-2xl text-center flex flex-col items-center gap-sm">
    <Icon name={icon} className="text-[40px] text-secondary-text" />
    <h3 className="font-headline text-headline-sm text-navy">{title}</h3>
    <p className="font-body text-body-md text-secondary-text max-w-md">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (!toasts.length) return null;
  const iconMap: Record<ToastMessage['type'], { name: string; cls: string }> = {
    success: { name: 'check_circle', cls: 'text-success' },
    error: { name: 'error', cls: 'text-error' },
    warning: { name: 'warning', cls: 'text-warning' },
    info: { name: 'info', cls: 'text-primary' },
  };
  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] no-print"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-surface border border-outline rounded-md p-3.5 shadow-lg flex items-start gap-3"
        >
          <Icon name={iconMap[t.type].name} className={`text-[20px] mt-0.5 shrink-0 ${iconMap[t.type].cls}`} />
          <div className="flex-1 min-w-0">
            <p className="font-label text-label-lg text-navy">{t.title}</p>
            {t.description && (
              <p className="font-body text-body-md text-secondary-text mt-0.5">{t.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="text-secondary-text hover:text-navy shrink-0"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const GoogleIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);
