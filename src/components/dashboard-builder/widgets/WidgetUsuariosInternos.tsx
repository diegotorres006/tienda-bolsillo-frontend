'use client';

/**
 * WidgetUsuariosInternos
 * Datos reales desde: GET /api/admin/usuarios-internos
 * Maneja correctamente el error 403 (sin permisos) con UI amigable.
 */

import React, { useEffect, useState } from 'react';
import { fetchInternalUsers } from '@/lib/api';

const ROL_LABEL: Record<string, string> = {
  PLATFORM_ADMIN: 'Admin',
  SECURITY_ADMIN: 'Seguridad',
  SUPPORT_STAFF: 'Soporte',
  AUDITOR: 'Auditor',
  ANALYST: 'Analista',
};

const ROL_COLOR: Record<string, string> = {
  PLATFORM_ADMIN: 'var(--color-brand)',
  SECURITY_ADMIN: 'var(--color-danger)',
  SUPPORT_STAFF: 'var(--color-info)',
  AUDITOR: 'var(--color-warning)',
  ANALYST: 'var(--color-success)',
};

// ── UI compartida: Widget sin permisos ────────────────────────────────────────
function NoAccess({ label }: { label: string }) {
  return (
    <div style={{
      height: '100%', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16,
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: 12,
        background: 'rgba(239,68,68,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="var(--color-danger)" strokeWidth="1.8">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
          <path d="M7 11V7a5 5 0 0110 0v4"/>
        </svg>
      </div>
      <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)', textAlign: 'center' }}>
        {label}
      </p>
      <p style={{
        fontSize: 11, color: 'var(--color-text-disabled)',
        textAlign: 'center', lineHeight: 1.5,
      }}>
        Tu rol no tiene acceso<br />a este módulo
      </p>
      <span style={{
        fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
        background: 'rgba(239,68,68,0.12)', color: 'var(--color-danger)',
        letterSpacing: '0.05em',
      }}>
        ACCESO RESTRINGIDO
      </span>
    </div>
  );
}

export default function WidgetUsuariosInternos() {
  const [users, setUsers]       = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [noAccess, setNoAccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchInternalUsers()
      .then((data) => {
        if (!cancelled) {
          const userList = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : (Array.isArray(data?.usuarios) ? data.usuarios : []));
          setUsers(userList);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = String(err);
          const isPermission = msg.toLowerCase().includes('permiso')
            || msg.includes('403')
            || msg.toLowerCase().includes('forbidden')
            || msg.toLowerCase().includes('denegado');
          setNoAccess(isPermission);
          setError(isPermission ? null : msg);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  // Agrupar por rol
  const rolCount: Record<string, number> = {};
  users.forEach((u) => {
    const rol = String(u.rol ?? u.role ?? 'OTRO');
    rolCount[rol] = (rolCount[rol] ?? 0) + 1;
  });

  if (noAccess) return <NoAccess label="Usuarios Internos" />;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 16, gap: 12 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: 4 }}>
            Usuarios Internos
          </p>
          {loading ? (
            <div style={{ width: 60, height: 36, borderRadius: 8, background: 'var(--color-bg-elevated)', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ) : error ? (
            <p style={{ fontSize: 12, color: 'var(--color-danger)' }}>{error}</p>
          ) : (
            <p style={{ fontSize: 36, fontWeight: 800, color: 'var(--color-brand-light)', lineHeight: 1 }}>
              {users.length}
            </p>
          )}
        </div>
        <div style={{
          width: 38, height: 38, borderRadius: 10, flexShrink: 0,
          background: 'rgba(108,99,255,0.14)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-light)" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
      </div>

      {/* Breakdown por roles */}
      {!loading && !error && Object.keys(rolCount).length > 0 && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'flex-end' }}>
          {Object.entries(rolCount).map(([rol, count]) => (
            <div key={rol} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{
                  width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                  background: ROL_COLOR[rol] ?? 'var(--color-text-muted)',
                }} />
                <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                  {ROL_LABEL[rol] ?? rol}
                </span>
              </div>
              <span style={{
                fontSize: 12, fontWeight: 700,
                color: ROL_COLOR[rol] ?? 'var(--color-text-primary)',
              }}>
                {count}
              </span>
            </div>
          ))}
          <p style={{ fontSize: 10, color: 'var(--color-text-disabled)', textAlign: 'right', marginTop: 4 }}>
            Datos en vivo · API Backend
          </p>
        </div>
      )}

      {!loading && !error && users.length === 0 && (
        <p style={{ fontSize: 12, color: 'var(--color-text-muted)', textAlign: 'center', marginTop: 'auto' }}>
          Sin usuarios registrados
        </p>
      )}
    </div>
  );
}
