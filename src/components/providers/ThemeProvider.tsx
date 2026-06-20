'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from 'react';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType | null>(null);

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Apply the theme to the DOM synchronously and return the resolved theme. */
function applyThemeToDOM(theme: Theme): 'light' | 'dark' {
  const root = document.documentElement;
  if (theme === 'system') {
    root.removeAttribute('data-theme');
    return getSystemTheme();
  }
  root.setAttribute('data-theme', theme);
  return theme;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('dark');
  // Track the current resolved color so setTheme can detect a real change
  // without depending on stale state inside its useCallback.
  const resolvedRef = useRef<'light' | 'dark'>('dark');

  // Initialise from storage on mount
  useEffect(() => {
    const stored = (localStorage.getItem('theme') as Theme | null) || 'system';
    setThemeState(stored);
    const r = applyThemeToDOM(stored);
    setResolvedTheme(r);
    resolvedRef.current = r;
  }, []);

  // Keep in sync with the OS preference while in "system" mode
  useEffect(() => {
    if (theme !== 'system') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      const r = applyThemeToDOM('system');
      setResolvedTheme(r);
      resolvedRef.current = r;
    };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    localStorage.setItem('theme', next);

    const nextResolved: 'light' | 'dark' = next === 'system' ? getSystemTheme() : next;
    const colorChanged = nextResolved !== resolvedRef.current;

    const apply = () => {
      resolvedRef.current = applyThemeToDOM(next);
      setResolvedTheme(resolvedRef.current);
      setThemeState(next);
    };

    const startViewTransition = (
      document as Document & {
        startViewTransition?: (cb: () => void) => void;
      }
    ).startViewTransition;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Only play the reveal animation when the visible color actually flips.
    // (e.g. system=dark → choosing "dark" stays dark, so no animation.)
    if (colorChanged && typeof startViewTransition === 'function' && !prefersReducedMotion) {
      document.documentElement.setAttribute('data-theme-transition', 'active');
      const transition = startViewTransition.call(document, apply) as unknown as {
        finished?: Promise<void>;
      };
      transition?.finished?.finally(() => {
        document.documentElement.removeAttribute('data-theme-transition');
      });
    } else {
      apply();
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
