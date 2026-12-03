'use client';

// Tema Sakura — modo oscuro (dashboard negro, ref 7) y modo claro (crema, ref 6).
// La clase .dark vive en <html>; el script inline del layout la fija antes del
// primer paint para que no haya parpadeo. El toggle añade .sk-theming para que
// todos los colores se transformen en 420 ms y luego la retira.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type SakuraTheme = 'dark' | 'light';

type ThemeCtx = {
  theme: SakuraTheme;
  dark: boolean;
  setTheme: (t: SakuraTheme) => void;
  toggle: () => void;
};

const Ctx = createContext<ThemeCtx>({
  theme: 'dark',
  dark: true,
  setTheme: () => {},
  toggle: () => {},
});

function apply(theme: SakuraTheme, animate: boolean): void {
  const el = document.documentElement;
  const dark = theme === 'dark';
  if (animate) el.classList.add('sk-theming');
  el.classList.toggle('dark', dark);
  el.style.colorScheme = dark ? 'dark' : 'light';
  try {
    localStorage.setItem('sakura-theme', theme);
  } catch {
    /* almacenamiento no disponible: el tema solo vive en la pestaña */
  }
  if (animate) window.setTimeout(() => el.classList.remove('sk-theming'), 520);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // SSR y primer render: oscuro (coincide con la clase inicial del <html>)
  const [theme, setThemeState] = useState<SakuraTheme>('dark');

  useEffect(() => {
    let saved: SakuraTheme = 'dark';
    try {
      const raw = localStorage.getItem('sakura-theme');
      if (raw === 'light' || raw === 'dark') saved = raw;
    } catch {
      /* sin almacenamiento */
    }
    // el script inline ya aplicó la clase; sincronizamos el estado inicial
    // con la preferencia persistida después de hidratar (SSR-safe).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setThemeState(document.documentElement.classList.contains('dark') ? 'dark' : saved);
    // por si el script no corrió (navegadores sin JS de almacenamiento)
    apply(saved, false);
  }, []);

  const setTheme = useCallback((t: SakuraTheme) => {
    setThemeState(t);
    apply(t, true);
  }, []);

  const toggle = useCallback(() => {
    setThemeState((prev) => {
      const next: SakuraTheme = prev === 'dark' ? 'light' : 'dark';
      apply(next, true);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ theme, dark: theme === 'dark', setTheme, toggle }),
    [theme, setTheme, toggle]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSakuraTheme(): ThemeCtx {
  return useContext(Ctx);
}
