'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Badge } from '@/widgets/Badge';
import { ROLE_LABELS, ROLE_BADGE_VARIANT, SIDEBAR_ACCESS } from '@/lib/constants';
import type { UserRole } from '@/lib/types';

// ─── Nav Item definition ──────────────────────────────────────
interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
      </svg>
    ),
    roles: SIDEBAR_ACCESS['dashboard'] as UserRole[],
  },
  {
    key: 'usuarios-internos',
    label: 'Usuarios Internos',
    href: '/dashboard/usuarios-internos',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87" />
        <path d="M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
    roles: SIDEBAR_ACCESS['usuarios-internos'] as UserRole[],
  },
  {
    key: 'clientes',
    label: 'Clientes y Mi Negocio',
    href: '/dashboard/clientes',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
    roles: SIDEBAR_ACCESS['clientes'] as UserRole[],
  },
  {
    key: 'kpis',
    label: 'Dashboard KPIs',
    href: '/dashboard/kpis',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" /><line x1="2" y1="20" x2="22" y2="20" />
      </svg>
    ),
    roles: SIDEBAR_ACCESS['kpis'] as UserRole[],
  },

  {
    key: 'tickets',
    label: 'Mesa de Ayuda',
    href: '/dashboard/tickets',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
      </svg>
    ),
    roles: SIDEBAR_ACCESS['tickets'] as UserRole[],
  },
  {
    key: 'crm',
    label: 'CRM & Campañas',
    href: '/dashboard/crm',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
    roles: SIDEBAR_ACCESS['crm'] as UserRole[],
  },
  {
    key: 'pagos',
    label: 'Pagos y Suscripciones',
    href: '/dashboard/pagos',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M16 8h-6a2 2 0 100 4h4a2 2 0 110 4H8" />
        <path d="M12 18V6" />
      </svg>
    ),
    roles: SIDEBAR_ACCESS['pagos'] as UserRole[],
  },
  {
    key: 'monitoreo',
    label: 'Monitoreo del Servicio',
    href: '/dashboard/monitoreo',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.07 4.93a10 10 0 010 14.14M4.93 4.93a10 10 0 000 14.14M15.54 8.46a5 5 0 010 7.07M8.46 8.46a5 5 0 000 7.07" />
      </svg>
    ),
    roles: SIDEBAR_ACCESS['monitoreo'] as UserRole[],
  },
];

// ─── Sidebar Component ────────────────────────────────────────
function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { user, logout, hasRole } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const visibleItems = NAV_ITEMS.filter(
    (item) => user && item.roles.includes(user.role)
  );

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <aside
      className="flex flex-col shrink-0 transition-all duration-300 ease-out relative z-20"
      style={{
        width: collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)',
        background: 'var(--color-bg-surface)',
        borderRight: '1px solid var(--color-border)',
        minHeight: '100vh',
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-3 p-4 h-16 shrink-0 overflow-hidden"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
          style={{ background: 'var(--logo-gradient)' }}
        >
          TB
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-text-primary whitespace-nowrap">Tienda Bolsillo</p>
            <p className="text-[10px] text-text-muted whitespace-nowrap">Portal Admin</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.key}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={[
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group',
                isActive
                  ? 'text-white'
                  : 'text-text-muted hover:text-text-primary hover:bg-surface-hover',
              ].join(' ')}
              style={
                isActive
                  ? {
                    background: 'var(--nav-active-bg)',
                    border: `1px solid var(--nav-active-border)`,
                  }
                  : {}
              }
            >
              <span className={`shrink-0 ${isActive ? 'text-brand-light' : 'text-text-muted group-hover:text-text-secondary'}`}>
                {item.icon}
              </span>
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
              {!collapsed && isActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User card */}
      <div
        className="p-3 shrink-0"
        style={{ borderTop: '1px solid var(--color-border)' }}
      >
        {user && (
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
            {/* Avatar */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 cursor-default"
              style={{ background: 'var(--logo-gradient)' }}
              title={user.fullName}
            >
              {user.avatarInitials}
            </div>
            {!collapsed && (
              <div className="flex-1 overflow-hidden">
                <p className="text-xs font-semibold text-text-primary truncate">{user.fullName}</p>
                <p className="text-[10px] text-text-muted truncate">{user.department}</p>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={handleLogout}
                title="Cerrar sesión"
                className="text-text-muted hover:text-danger transition-colors p-1 shrink-0"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-16 mt-4 w-6 h-6 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary transition-all hover:scale-110"
        style={{
          background: 'var(--color-bg-elevated)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
        }}
        title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: collapsed ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform 300ms ease' }}
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </aside>
  );
}

// ─── ThemeToggle Button ───────────────────────────────────────
function ThemeToggleButton() {
  const { theme, toggleTheme, themeLabel } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      id="theme-toggle-btn"
      onClick={toggleTheme}
      title={`Cambiar a ${isDark ? 'Tienda Bolsillo' : 'Modo Oscuro'}`}
      aria-label={`Tema actual: ${themeLabel}. Click para cambiar.`}
      className="relative flex items-center gap-2 px-3 py-1.5 rounded-full transition-all duration-300 hover:scale-105 active:scale-95"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(56,189,248,0.10))'
          : 'linear-gradient(135deg, rgba(204,0,0,0.10), rgba(255,68,68,0.06))',
        border: `1px solid var(--color-border)`,
        color: 'var(--color-text-muted)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Track */}
      <div
        className="relative w-10 h-5 rounded-full transition-all duration-300 shrink-0"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, #6C63FF, #38BDF8)'
            : 'linear-gradient(135deg, #CC0000, #FF4444)',
        }}
      >
        {/* Thumb */}
        <div
          className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-300"
          style={{ left: isDark ? '0.125rem' : '1.375rem' }}
        />
      </div>
      {/* Label */}
      <span className="text-xs font-medium whitespace-nowrap hidden sm:block" style={{ color: 'var(--color-text-secondary)' }}>
        {isDark ? '🌙 Oscuro' : '☀️ Corporativo'}
      </span>
    </button>
  );
}

// ─── Header Component ─────────────────────────────────────────
function Header() {
  const { user, isReadOnly } = useAuth();
  const pathname = usePathname();

  const currentNav = NAV_ITEMS.find(
    (item) => pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
  );

  return (
    <header
      className="h-16 flex items-center justify-between px-6 shrink-0"
      style={{
        background: 'var(--color-bg-surface)',
        borderBottom: '1px solid var(--color-border)',
      }}
    >
      <div>
        <h1 className="text-sm font-semibold text-text-primary">
          {currentNav?.label ?? 'Dashboard'}
        </h1>
        <p className="text-xs text-text-muted">
          {new Date().toLocaleDateString('es-EC', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggleButton />
        {isReadOnly && (
          <Badge variant="warning" size="sm" dot={false}>
            Solo lectura
          </Badge>
        )}
        {user && (
          <Badge variant={ROLE_BADGE_VARIANT[user.role]} size="sm" dot={false}>
            {ROLE_LABELS[user.role]}
          </Badge>
        )}
        {user && (
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white cursor-default"
            style={{ background: 'var(--logo-gradient)' }}
            title={user.email}
          >
            {user.avatarInitials}
          </div>
        )}
      </div>
    </header>
  );
}

// ─── Dashboard Layout ─────────────────────────────────────────
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isAuthenticated) {
      router.replace('/login');
    }
  }, [mounted, isAuthenticated, router]);

  if (!mounted || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg-base)' }}>
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
            style={{ background: 'var(--logo-gradient)' }}
          >
            TB
          </div>
          <div
            className="w-6 h-6 rounded-full border-2 border-brand border-t-transparent animate-spin"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--color-bg-base)' }}>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
