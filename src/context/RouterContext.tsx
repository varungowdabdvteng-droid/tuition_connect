import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

interface ParsedRoute {
  path: string;
  query: URLSearchParams;
  hashSection: string | null;
}

function parseHash(): ParsedRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [beforeSection, hashSection] = raw.split('#');
  const [pathPart, queryPart] = beforeSection.split('?');
  const normalizedPath = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return {
    path: normalizedPath === '' ? '/' : normalizedPath,
    query: new URLSearchParams(queryPart || ''),
    hashSection: hashSection || null,
  };
}

interface RouterContextValue {
  path: string;
  query: URLSearchParams;
  navigate: (to: string) => void;
  goBack: () => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<ParsedRoute>(() => {
    try {
      if (window.location.hash !== '#/') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/`);
      }
    } catch {
      // Ignore history errors in restricted frames
    }
    return { path: '/', query: new URLSearchParams(), hashSection: null };
  });

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash();
      setRoute(next);
      if (next.hashSection) {
        requestAnimationFrame(() => {
          const el = document.getElementById(next.hashSection!);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`;
    const [beforeSection, section] = target.split('#');
    const [pathPart, queryPart] = beforeSection.split('?');
    const normalizedPath = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
    const nextRoute: ParsedRoute = {
      path: normalizedPath === '' ? '/' : normalizedPath,
      query: new URLSearchParams(queryPart || ''),
      hashSection: section || null,
    };
    const currentBefore = window.location.hash.replace(/^#/, '').split('#')[0] || '/';
    if (window.location.hash !== `#${target}`) {
      window.location.hash = target;
    }
    setRoute(nextRoute);
    if (section && (currentBefore === beforeSection || beforeSection === '/')) {
      requestAnimationFrame(() => {
        const el = document.getElementById(section);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, []);

  const goBack = useCallback(() => {
    window.history.back();
  }, []);

  const value = useMemo(
    () => ({ path: route.path, query: route.query, navigate, goBack }),
    [route.path, route.query, navigate, goBack],
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
};

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used within RouterProvider');
  return ctx;
}
