'use client';

/**
 * WidgetClientesActivos
 * Datos reales desde: GET /api/identity-updates/admin/all (estado = 'Aprobado')
 * Usamos este endpoint porque el rol de Admin sí tiene acceso a él (a diferencia
 * de /api/customers y /api/providers que están restringidos en FastAPI).
 */

import React, { useEffect, useState } from 'react';
import { fetchIdentityUpdatesAll } from '@/lib/api';

interface Stats {
  clientesFinales: number;
  miNegocio: number;
  loading: boolean;
  noAccess: boolean;
  errorMsg: string | null;
}

function isPermissionError(msg: string): boolean {
  const low = msg.toLowerCase();
  return low.includes('permiso') || 
         low.includes('403') || 
         low.includes('forbidden') || 
         low.includes('unauthorized') || 
         low.includes('denegado');
}

export default function WidgetClientesActivos() {
  const [stats, setStats] = useState<Stats>({
    clientesFinales: 0,
    miNegocio: 0,
    loading: true,
    noAccess: false,
    errorMsg: null,
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        // Obtenemos hasta 100 registros (sin filtrar por estado) para contabilizar
        const records = await fetchIdentityUpdatesAll(undefined, 0, 100);
        if (cancelled) return;

        let clientes = 0;
        let negocios = 0;

        records.forEach(r => {
          if (r.cliente_id !== null) clientes++;
          if (r.proveedor_id !== null) negocios++;
        });

        setStats({
          clientesFinales: clientes,
          miNegocio: negocios,
          loading: false,
          noAccess: false,
          errorMsg: null,
        });

      } catch (err) {
        if (cancelled) return;
        const msg = String(err);
        setStats({
          clientesFinales: 0,
          miNegocio: 0,
          loading: false,
          noAccess: isPermissionError(msg),
          errorMsg: msg,
        });
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const total = stats.clientesFinales + stats.miNegocio;

  // ── Sin permisos ─────────────────────────────────────────────────────────
  if (stats.noAccess) {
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
          Clientes Activos
        </p>
        <p style={{ fontSize: 11, color: 'var(--color-text-disabled)', textAlign: 'center', lineHeight: 1.5 }}>
          Tu rol no tiene acceso<br />a este módulo
        </p>
        <span style={{
          fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
          background: 'rgba(239,68,68,0.12)', color: 'var(--color-danger)',
          letterSpacing: '0.05em',
        }}>ACCESO RESTRINGIDO</span>
      </div>
    );
  }

  // ── Error general (diferente a 403) ──────────────────────────────────────
  if (!stats.loading && stats.errorMsg) {
    return (
      <div style={{
        height: '100%', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16,
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
          stroke="var(--color-danger)" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
          Clientes Activos
        </p>
        <p style={{
          fontSize: 10, color: 'var(--color-danger)', textAlign: 'center',
          maxWidth: 200, wordBreak: 'break-word', lineHeight: 1.4,
        }}>
          {stats.errorMsg}
        </p>
      </div>
    );
  }

  return (
    <div style={{
      height: '100%', display: 'flex', flexDirection: 'column',
      padding: '16px', gap: 12,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: 4 }}>
            Clientes Activos
          </p>
          {stats.loading ? (
            <div style={{ width: 72, height: 36, borderRadius: 8, background: 'var(--color-bg-elevated)', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ) : (
            <p style={{ fontSize: 36, fontWeight: 800, color: 'var(--color-success)', lineHeight: 1 }}>
              {total.toLocaleString()}
            </p>
          )}
        </div>
        <div style={{
          width: 38, height: 38, borderRadius: 10, flexShrink: 0,
          background: 'rgba(34,197,94,0.14)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
          </svg>
        </div>
      </div>

      {/* Breakdown */}
      {!stats.loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, justifyContent: 'flex-end' }}>
          {/* Cliente Final */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-success)', flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Cliente Final</span>
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-primary)' }}>
              {stats.clientesFinales.toLocaleString()}
            </span>
          </div>
          <div style={{ height: 4, borderRadius: 4, background: 'var(--color-bg-elevated)', overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 4, background: 'var(--color-success)',
              width: total > 0 ? `${(stats.clientesFinales / total) * 100}%` : '0%',
              transition: 'width 0.8s ease',
            }} />
          </div>

          {/* Mi Negocio */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-brand)', flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Mi Negocio</span>
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-primary)' }}>
              {stats.miNegocio.toLocaleString()}
            </span>
          </div>
          <div style={{ height: 4, borderRadius: 4, background: 'var(--color-bg-elevated)', overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 4, background: 'var(--color-brand)',
              width: total > 0 ? `${(stats.miNegocio / total) * 100}%` : '0%',
              transition: 'width 0.8s ease',
            }} />
          </div>

          <p style={{ fontSize: 10, color: 'var(--color-text-disabled)', textAlign: 'right', marginTop: 2 }}>
            Datos en vivo · /api/identity-updates/admin/all
          </p>
        </div>
      )}
    </div>
  );
}
