import React, { useEffect, useRef, useState } from 'react';
import { dashboardPathForRole, useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { Icon } from './UI';

export const PortalLoginMenu: React.FC<{ align?: 'left' | 'right' }> = ({ align = 'right' }) => {
  const { navigate } = useRouter();
  const { firebaseUser, emailVerified, activeRole, pendingRole } = useApp();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (firebaseUser && !emailVerified) {
    return (
      <button
        type="button"
        onClick={() => navigate(pendingRole === 'teacher' ? '/teacher-portal' : '/portal')}
        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] border border-primary bg-primary-container text-primary hover:opacity-90 transition-colors font-label text-label-lg whitespace-nowrap"
      >
        <Icon name="mark_email_unread" className="text-[18px]" />
        <span>Verify Email</span>
      </button>
    );
  }

  if (firebaseUser && emailVerified && activeRole) {
    return (
      <button
        type="button"
        onClick={() => navigate(dashboardPathForRole(activeRole))}
        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover transition-colors font-label text-label-lg whitespace-nowrap"
      >
        <Icon name="dashboard" className="text-[18px]" />
        <span>Open Dashboard</span>
      </button>
    );
  }

  const portals = [
    {
      label: 'Student & Parent Portal',
      desc: 'Classes, bookings & child progress',
      icon: 'school',
      to: '/portal',
    },
    {
      label: 'Teacher Portal',
      desc: 'Batches, demos & courses',
      icon: 'cast_for_education',
      to: '/teacher-portal',
    },
    {
      label: 'Admin Portal',
      desc: 'Restricted • Verification & ops',
      icon: 'admin_panel_settings',
      to: '/admin-portal',
    },
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] border border-outline-strong bg-surface text-on-surface hover:bg-surface-variant transition-colors duration-state-change font-label text-label-lg whitespace-nowrap"
      >
        <span>Login</span>
        <Icon name={open ? 'expand_less' : 'expand_more'} className="text-[18px]" />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} mt-2 w-72 bg-surface border border-outline rounded-md shadow-lg p-1.5 z-50 flex flex-col gap-1`}
        >
          {portals.map((item) => (
            <button
              key={item.to}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                navigate(item.to);
              }}
              className="w-full flex items-center gap-3 p-2.5 rounded-[8px] text-left hover:bg-primary-container transition-colors"
            >
              <div className="w-9 h-9 rounded-[8px] bg-surface-variant text-navy flex items-center justify-center shrink-0">
                <Icon name={item.icon} className="text-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="font-label text-label-lg text-navy truncate">{item.label}</p>
                <p className="font-body text-label-md text-secondary-text truncate">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
