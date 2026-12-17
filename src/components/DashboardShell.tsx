import React, { useState } from 'react';
import { BrandLogo, Icon } from './UI';
import { useRouter } from '../context/RouterContext';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: string;
  badge?: string | number;
  badgeTone?: 'primary' | 'success' | 'warning' | 'error';
  href?: string;
}

export const DashboardShell: React.FC<{
  ariaLabel: string;
  adminVariant?: boolean;
  subtitle?: string;
  items: SidebarNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onLogout: () => void;
  headerLeft: React.ReactNode;
  headerRight: React.ReactNode;
  children: React.ReactNode;
}> = ({
  ariaLabel,
  adminVariant = false,
  subtitle,
  items,
  activeId,
  onSelect,
  onLogout,
  headerLeft,
  headerRight,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { navigate } = useRouter();

  const badgeClass = (tone?: SidebarNavItem['badgeTone']) => {
    switch (tone) {
      case 'success':
        return 'bg-success-container text-on-success-container';
      case 'warning':
        return 'bg-warning-container text-on-warning-container';
      case 'error':
        return 'bg-error-container text-on-error-container';
      default:
        return 'bg-primary text-on-primary';
    }
  };

  const renderNav = (closeAfter = false) => (
    <div className="flex flex-col justify-between h-full">
      <div className="p-md flex flex-col gap-md overflow-y-auto">
        <div className="px-2 py-1 flex items-center justify-between">
          <BrandLogo
            size="sm"
            adminVariant={adminVariant}
            subtitle={subtitle}
            onClick={() => {
              navigate('/');
              if (closeAfter) setMobileOpen(false);
            }}
          />
          {closeAfter && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="w-8 h-8 rounded-[8px] hover:bg-surface-variant flex items-center justify-center text-secondary-text"
            >
              <Icon name="close" />
            </button>
          )}
        </div>

        <nav className="flex flex-col gap-1" aria-label={ariaLabel}>
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.href) {
                    navigate(item.href);
                  } else {
                    onSelect(item.id);
                  }
                  if (closeAfter) setMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-[8px] text-left transition-colors duration-state-change ${
                  active
                    ? 'bg-primary-container text-primary font-label text-label-lg'
                    : 'text-on-surface-variant hover:bg-surface-variant font-body text-body-md'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon name={item.icon} className="text-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== '' && item.badge !== 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-label text-label-md tabular-nums shrink-0 ${badgeClass(
                      item.badgeTone,
                    )}`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
      <div className="p-md border-t border-outline shrink-0">
        <button
          type="button"
          onClick={() => {
            onLogout();
            if (closeAfter) setMobileOpen(false);
          }}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-[8px] text-error hover:bg-error-container font-label text-label-lg transition-colors duration-state-change"
        >
          <Icon name="logout" className="text-[18px]" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-on-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-surface border-r border-outline flex-col sticky top-0 h-screen">
        {renderNav(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-navy/50 flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="w-72 max-w-[85vw] bg-surface h-full shadow-xl border-r border-outline">
            {renderNav(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-surface border-b border-outline px-md lg:px-xl h-16 flex items-center justify-between gap-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Toggle menu"
              className="lg:hidden w-9 h-9 rounded-[8px] border border-outline flex items-center justify-center text-navy shrink-0"
            >
              <Icon name="menu" className="text-[20px]" />
            </button>
            {headerLeft}
          </div>
          <div className="flex items-center gap-md shrink-0">{headerRight}</div>
        </header>

        <main className="flex-1 p-md lg:p-xl max-w-7xl w-full mx-auto flex flex-col gap-xl min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
