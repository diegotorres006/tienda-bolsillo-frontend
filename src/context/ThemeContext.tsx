'use client';

/**
 * ============================================================
 * TIENDA BOLSILLO — ADMIN PORTAL
 * ThemeContext.tsx — Proveedor global de temas
 *
 * - Persiste el tema elegido en localStorage (clave: tb_theme)
 * - Aplica los tokens CSS en document.documentElement
 * - Expone: theme, setTheme, toggleTheme, themeLabel
 * ============================================================
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';

import {
  type ThemeId,
  THEMES,
  THEME_LABELS,
  THEME_STORAGE_KEY,
  DEFAULT_THEME,
  themeTokensToCssVars,
} from '@/lib/theme.config';

// ─── Context Shape ────────────────────────────────────────────
interface ThemeContextValue {
  /** Tema activo */
  theme: ThemeId;
  /** Cambiar a un tema específico */
  setTheme: (theme: ThemeId) => void;
  /** Alternar entre los dos temas */
  toggleTheme: () => void;
  /** Etiqueta legible del tema activo */
  themeLabel: string;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// ─── Helpers ──────────────────────────────────────────────────

/** Lee el tema guardado en localStorage de forma segura */
function getStoredTheme(): ThemeId {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'brand-light') return stored;
  } catch {
    // localStorage no disponible (modo privado extremo, etc.)
  }
  return DEFAULT_THEME;
}

/** Aplica las variables CSS del tema al elemento raíz del documento */
function applyThemeToDom(themeId: ThemeId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const vars = themeTokensToCssVars(THEMES[themeId]);
  Object.entries(vars).forEach(([prop, value]) => {
    root.style.setProperty(prop, value);
  });
  // También marcamos el data-theme para posibles overrides CSS adicionales
  root.setAttribute('data-theme', themeId);
}

// ─── Provider ─────────────────────────────────────────────────
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);

  // Rehidratación: leer localStorage y aplicar tema al montar
  useEffect(() => {
    const stored = getStoredTheme();
    setThemeState(stored);
    applyThemeToDom(stored);
  }, []);

  const setTheme = useCallback((newTheme: ThemeId) => {
    setThemeState(newTheme);
    applyThemeToDom(newTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    } catch {
      // silently fail
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: ThemeId = current === 'dark' ? 'brand-light' : 'dark';
      applyThemeToDom(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // silently fail
      }
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      themeLabel: THEME_LABELS[theme],
    }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return ctx;
}
