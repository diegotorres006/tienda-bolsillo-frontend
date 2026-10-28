/**
 * ============================================================
 * TIENDA BOLSILLO — ADMIN PORTAL
 * theme.config.ts — Configuración Global de Temas
 *
 * Este archivo es la ÚNICA fuente de verdad para los tokens
 * de diseño. Nunca hardcodees colores en los componentes;
 * usa siempre las variables CSS definidas aquí.
 * ============================================================
 */

export type ThemeId = 'dark' | 'brand-light';

/** Clave usada en localStorage para persistir el tema */
export const THEME_STORAGE_KEY = 'tb_theme';

/** Tema por defecto de la aplicación */
export const DEFAULT_THEME: ThemeId = 'brand-light';

/** Etiquetas legibles para el UI */
export const THEME_LABELS: Record<ThemeId, string> = {
  'dark': 'Modo Oscuro',
  'brand-light': 'Tienda Bolsillo',
};

/**
 * Todos los tokens de diseño de un tema.
 * Cada propiedad mapea directamente a una variable CSS en globals.css.
 */
export interface ThemeTokens {
  /* ── Fondos ─────────────────────────────────────── */
  bgBase: string;
  bgSurface: string;
  bgElevated: string;
  bgHover: string;

  /* ── Brand / Acento ─────────────────────────────── */
  brand: string;
  brandLight: string;
  brandDark: string;
  brandGlow: string;

  /* ── Semánticos ─────────────────────────────────── */
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;

  /* ── Texto ──────────────────────────────────────── */
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textDisabled: string;

  /* ── Bordes ─────────────────────────────────────── */
  border: string;
  borderSubtle: string;
  borderFocus: string;

  /* ── Sombras ─────────────────────────────────────── */
  shadowSm: string;
  shadowMd: string;
  shadowLg: string;
  shadowBrand: string;

  /* ── Elementos de identidad visual ──────────────── */
  /** Gradiente del logo/avatar TB en sidebar y login */
  logoGradient: string;
  /** Fondo del item activo en la nav */
  navActiveBg: string;
  /** Borde del item activo en la nav */
  navActiveBorder: string;
  /** Fondo animado de la página de login */
  gradientBgFrom: string;
  gradientBgMid: string;
  gradientBgTo: string;
}

/** ============================================================
 *  TEMA 1 — DARK (oscuro, morado/azul)  — el actual
 *  ============================================================ */
const darkTheme: ThemeTokens = {
  bgBase:     '#0F1117',
  bgSurface:  '#1A1D27',
  bgElevated: '#242736',
  bgHover:    '#2E3347',

  brand:      '#6C63FF',
  brandLight: '#8B85FF',
  brandDark:  '#5046E5',
  brandGlow:  'rgba(108, 99, 255, 0.25)',

  success:    '#22C55E',
  successBg:  'rgba(34, 197, 94, 0.12)',
  warning:    '#F59E0B',
  warningBg:  'rgba(245, 158, 11, 0.12)',
  danger:     '#EF4444',
  dangerBg:   'rgba(239, 68, 68, 0.12)',
  info:       '#38BDF8',
  infoBg:     'rgba(56, 189, 248, 0.12)',

  textPrimary:   '#F1F5F9',
  textSecondary: '#CBD5E1',
  textMuted:     '#94A3B8',
  textDisabled:  '#475569',

  border:       '#2E3347',
  borderSubtle: '#1E2235',
  borderFocus:  '#6C63FF',

  shadowSm:    '0 1px 3px rgba(0,0,0,0.4)',
  shadowMd:    '0 4px 16px rgba(0,0,0,0.5)',
  shadowLg:    '0 8px 32px rgba(0,0,0,0.6)',
  shadowBrand: '0 0 20px rgba(108, 99, 255, 0.3)',

  logoGradient:    'linear-gradient(135deg, #6C63FF, #38BDF8)',
  navActiveBg:     'linear-gradient(135deg, rgba(108,99,255,0.25), rgba(56,189,248,0.1))',
  navActiveBorder: 'rgba(108,99,255,0.3)',

  gradientBgFrom: '#0F1117',
  gradientBgMid:  '#1a1040',
  gradientBgTo:   '#0F1117',
};

/** ============================================================
 *  TEMA 2 — TIENDA BOLSILLO LIGHT (blanco + rojo Ferrari)
 *  ============================================================ */
const brandLightTheme: ThemeTokens = {
  bgBase:     '#FFFFFF',
  bgSurface:  '#F7F7F7',
  bgElevated: '#EFEFEF',
  bgHover:    '#FFE5E5',

  brand:      '#CC0000',   // Rojo Ferrari
  brandLight: '#E53333',
  brandDark:  '#990000',
  brandGlow:  'rgba(204, 0, 0, 0.18)',

  success:    '#16A34A',
  successBg:  'rgba(22, 163, 74, 0.10)',
  warning:    '#D97706',
  warningBg:  'rgba(217, 119, 6, 0.10)',
  danger:     '#CC0000',
  dangerBg:   'rgba(204, 0, 0, 0.10)',
  info:       '#0284C7',
  infoBg:     'rgba(2, 132, 199, 0.10)',

  textPrimary:   '#111111',
  textSecondary: '#333333',
  textMuted:     '#666666',
  textDisabled:  '#AAAAAA',

  border:       '#DDDDDD',
  borderSubtle: '#EEEEEE',
  borderFocus:  '#CC0000',

  shadowSm:    '0 1px 3px rgba(0,0,0,0.08)',
  shadowMd:    '0 4px 16px rgba(0,0,0,0.10)',
  shadowLg:    '0 8px 32px rgba(0,0,0,0.14)',
  shadowBrand: '0 0 20px rgba(204, 0, 0, 0.20)',

  logoGradient:    'linear-gradient(135deg, #CC0000, #FF4444)',
  navActiveBg:     'linear-gradient(135deg, rgba(204,0,0,0.12), rgba(255,68,68,0.06))',
  navActiveBorder: 'rgba(204,0,0,0.30)',

  gradientBgFrom: '#FFFFFF',
  gradientBgMid:  '#FFF0F0',
  gradientBgTo:   '#FFFFFF',
};

/** Mapa completo de temas */
export const THEMES: Record<ThemeId, ThemeTokens> = {
  'dark':        darkTheme,
  'brand-light': brandLightTheme,
};

/**
 * Convierte los tokens de un tema en un objeto de variables CSS.
 * Se usa en ThemeContext para aplicar el tema al documento.
 */
export function themeTokensToCssVars(tokens: ThemeTokens): Record<string, string> {
  return {
    '--color-bg-base':     tokens.bgBase,
    '--color-bg-surface':  tokens.bgSurface,
    '--color-bg-elevated': tokens.bgElevated,
    '--color-bg-hover':    tokens.bgHover,

    '--color-brand':       tokens.brand,
    '--color-brand-light': tokens.brandLight,
    '--color-brand-dark':  tokens.brandDark,
    '--color-brand-glow':  tokens.brandGlow,

    '--color-success':     tokens.success,
    '--color-success-bg':  tokens.successBg,
    '--color-warning':     tokens.warning,
    '--color-warning-bg':  tokens.warningBg,
    '--color-danger':      tokens.danger,
    '--color-danger-bg':   tokens.dangerBg,
    '--color-info':        tokens.info,
    '--color-info-bg':     tokens.infoBg,

    '--color-text-primary':   tokens.textPrimary,
    '--color-text-secondary': tokens.textSecondary,
    '--color-text-muted':     tokens.textMuted,
    '--color-text-disabled':  tokens.textDisabled,

    '--color-border':        tokens.border,
    '--color-border-subtle': tokens.borderSubtle,
    '--color-border-focus':  tokens.borderFocus,

    '--shadow-sm':    tokens.shadowSm,
    '--shadow-md':    tokens.shadowMd,
    '--shadow-lg':    tokens.shadowLg,
    '--shadow-brand': tokens.shadowBrand,

    '--logo-gradient':     tokens.logoGradient,
    '--nav-active-bg':     tokens.navActiveBg,
    '--nav-active-border': tokens.navActiveBorder,

    '--gradient-bg-from': tokens.gradientBgFrom,
    '--gradient-bg-mid':  tokens.gradientBgMid,
    '--gradient-bg-to':   tokens.gradientBgTo,
  };
}
