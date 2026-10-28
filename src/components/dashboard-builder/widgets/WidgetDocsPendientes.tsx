'use client';

/**
 * WidgetDocsPendientes
 * Datos reales desde: GET /api/identity-updates/admin/pending
 * Muestra: cantidad de solicitudes de identidad pendientes de revisión
 */

import React, { useEffect, useState } from 'react';
import { fetchIdentityUpdatesPending } from '@/lib/api';
import type { IdentityUpdateRecord } from '@/lib/types';

export default function WidgetDocsPendientes() {
  const [docs, setDocs]       = useState<IdentityUpdateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchIdentityUpdatesPending()
      .then((data) => {
        if (!cancelled) { setDocs(data); setLoading(false); }
      })
      .catch((err) => {
        if (!cancelled) { setError(String(err)); setLoading(false); }
      });
    return () => { cancelled = true; };
  }, []);

  // Separar por tipo: cliente vs proveedor
  const clienteDocs   = docs.filter((d) => d.cliente_id !== null);
  const proveedorDocs = docs.filter((d) => d.proveedor_id !== null);

  const isUrgent = docs.length >= 5;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 16, gap: 12 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: 4 }}>
            Docs. Pendientes
          </p>
          {loading ? (
            <div style={{ width: 60, height: 36, borderRadius: 8, background: 'var(--color-bg-elevated)', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ) : error ? (
            <p style={{ fontSize: 12, color: 'var(--color-danger)' }}>Error al cargar</p>
          ) : (
            <p style={{ fontSize: 36, fontWeight: 800, lineHeight: 1, color: isUrgent ? 'var(--color-danger)' : 'var(--color-warning)' }}>
              {docs.length}
            </p>
          )}
        </div>
        <div style={{
          width: 38, height: 38, borderRadius: 10, flexShrink: 0,
          background: isUrgent ? 'rgba(239,68,68,0.14)' : 'rgba(245,158,11,0.14)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke={isUrgent ? 'var(--color-danger)' : 'var(--color-warning)'} strokeWidth="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
        </div>
      </div>

      {/* Breakdown y últimas solicitudes */}
      {!loading && !error && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'flex-end' }}>
          {docs.length === 0 ? (
            <div style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 6,
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="1.5">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <p style={{ fontSize: 11, color: 'var(--color-success)', fontWeight: 600 }}>Todo al día</p>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                {/* Cliente Final */}
                <div style={{
                  flex: 1, padding: '8px 10px', borderRadius: 8,
                  background: 'rgba(245,158,11,0.08)',
                  border: '1px solid rgba(245,158,11,0.2)',
                  display: 'flex', flexDirection: 'column', gap: 2,
                }}>
                  <span style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Cliente Final</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-warning)' }}>
                    {clienteDocs.length}
                  </span>
                </div>
                {/* Mi Negocio */}
                <div style={{
                  flex: 1, padding: '8px 10px', borderRadius: 8,
                  background: 'rgba(108,99,255,0.08)',
                  border: '1px solid rgba(108,99,255,0.2)',
                  display: 'flex', flexDirection: 'column', gap: 2,
                }}>
                  <span style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Mi Negocio</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-brand-light)' }}>
                    {proveedorDocs.length}
                  </span>
                </div>
              </div>

              {/* Últimas 3 solicitudes */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {docs.slice(0, 3).map((doc) => (
                  <div key={doc.id} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '5px 8px', borderRadius: 6,
                    background: 'var(--color-bg-elevated)',
                  }}>
                    <span style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>
                      #{doc.id} · {doc.cliente_id ? 'Cliente' : 'Negocio'}
                    </span>
                    <span style={{
                      fontSize: 9, fontWeight: 600, padding: '2px 6px', borderRadius: 4,
                      background: 'rgba(245,158,11,0.15)', color: 'var(--color-warning)',
                      textTransform: 'uppercase',
                    }}>
                      {doc.estado}
                    </span>
                  </div>
                ))}
                {docs.length > 3 && (
                  <p style={{ fontSize: 10, color: 'var(--color-text-disabled)', textAlign: 'center' }}>
                    +{docs.length - 3} más pendientes
                  </p>
                )}
              </div>
            </>
          )}
          <p style={{ fontSize: 10, color: 'var(--color-text-disabled)', textAlign: 'right' }}>
            Datos en vivo · API Backend
          </p>
        </div>
      )}
    </div>
  );
}
