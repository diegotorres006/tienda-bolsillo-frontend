'use client';

/**
 * WidgetTopNegocios — TABLA DINÁMICA con datos reales
 * Datos reales desde: GET /api/metrics/negocios
 * Maneja correctamente error 403 (sin permisos) con UI amigable.
 */

import React, { useEffect, useState } from 'react';
import { fetchMetricasNegocios } from '@/lib/api';
import type { MetricasNegocio } from '@/lib/types';

type SortKey = 'ingresos_totales' | 'ventas_completadas' | 'tasa_conversion_ofertas' | 'ticket_promedio';

const COLS: { key: SortKey; label: string; format: (v: number) => string }[] = [
  { key: 'ingresos_totales',        label: 'Ingresos',    format: (v) => v != null ? `$${v.toLocaleString('es', { maximumFractionDigits: 0 })}` : '$0' },
  { key: 'ventas_completadas',      label: 'Ventas',      format: (v) => v != null ? v.toLocaleString() : '0' },
  { key: 'tasa_conversion_ofertas', label: 'Conversión',  format: (v) => v != null ? `${(v * 100).toFixed(1)}%` : '0.0%' },
  { key: 'ticket_promedio',         label: 'Ticket Prom', format: (v) => v != null ? `$${v.toFixed(2)}` : '$0.00' },
];

export default function WidgetTopNegocios() {
  const [items, setItems]       = useState<MetricasNegocio[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [noAccess, setNoAccess] = useState(false);
  const [sortKey, setSortKey]   = useState<SortKey>('ingresos_totales');
  const [sortAsc, setSortAsc]   = useState(false);
  const [search, setSearch]     = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchMetricasNegocios(1, 50)
      .then(({ items }) => {
        if (!cancelled) { setItems(items); setLoading(false); }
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

  const handleSort = (key: SortKey) => {
    if (key === sortKey) setSortAsc((a) => !a);
    else { setSortKey(key); setSortAsc(false); }
  };

  const filtered = items
    .filter((i) => i.nombre_comercial.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });

  const maxIngreso = Math.max(...items.map((i) => i.ingresos_totales), 1);

  // ── Sin permisos ──────────────────────────────────────────────────────────
  if (noAccess) {
    return (
      <div style={{
        height: '100%', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20,
      }}>
        <div style={{
          width: 48, height: 48, borderRadius: 14,
          background: 'rgba(239,68,68,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
            stroke="var(--color-danger)" strokeWidth="1.8">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0110 0v4"/>
          </svg>
        </div>
        <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-secondary)', textAlign: 'center' }}>
          Top Negocios
        </p>
        <p style={{ fontSize: 11, color: 'var(--color-text-disabled)', textAlign: 'center', lineHeight: 1.5 }}>
          Tu rol no tiene permiso<br />para listar métricas
        </p>
        <span style={{
          fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 4,
          background: 'rgba(239,68,68,0.12)', color: 'var(--color-danger)',
          letterSpacing: '0.05em',
        }}>ACCESO RESTRINGIDO</span>
      </div>
    );
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header interno */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 14px', borderBottom: '1px solid var(--color-border)', flexShrink: 0, gap: 8,
      }}>
        <div>
          <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-primary)' }}>
            Top Negocios
          </p>
          <p style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>
            {loading ? 'Cargando...' : error ? 'Error' : `${items.length} negocios · datos reales`}
          </p>
        </div>
        {/* Buscador */}
        {!loading && !error && (
          <div style={{ position: 'relative' }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2"
              style={{ position: 'absolute', left: 7, top: '50%', transform: 'translateY(-50%)' }}>
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar negocio..."
              style={{
                paddingLeft: 22, paddingRight: 8, paddingTop: 4, paddingBottom: 4,
                fontSize: 11, borderRadius: 6, border: '1px solid var(--color-border)',
                background: 'var(--color-bg-elevated)', color: 'var(--color-text-primary)',
                outline: 'none', width: 130,
              }}
            />
          </div>
        )}
      </div>

      {/* Tabla */}
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} style={{
                height: 32, borderRadius: 6,
                background: 'var(--color-bg-elevated)',
                animation: 'pulse 1.5s ease-in-out infinite',
                animationDelay: `${n * 0.1}s`,
              }} />
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: 20, textAlign: 'center' }}>
            <p style={{ fontSize: 12, color: 'var(--color-danger)' }}>{error}</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr style={{ background: 'var(--color-bg-elevated)', position: 'sticky', top: 0, zIndex: 1 }}>
                <th style={{ padding: '6px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                  # Negocio
                </th>
                {COLS.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    style={{
                      padding: '6px 10px', textAlign: 'right', cursor: 'pointer',
                      fontWeight: 600, color: sortKey === col.key ? 'var(--color-brand-light)' : 'var(--color-text-muted)',
                      userSelect: 'none', whiteSpace: 'nowrap',
                    }}
                  >
                    {col.label}
                    {sortKey === col.key && (
                      <span style={{ marginLeft: 3 }}>{sortAsc ? '↑' : '↓'}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: 20, textAlign: 'center', color: 'var(--color-text-muted)' }}>
                    Sin resultados
                  </td>
                </tr>
              ) : (
                filtered.map((negocio, idx) => {
                  const pct = (negocio.ingresos_totales / maxIngreso) * 100;
                  return (
                    <tr
                      key={negocio.proveedor_id}
                      style={{
                        borderBottom: '1px solid var(--color-border)',
                        background: idx % 2 === 0 ? 'transparent' : 'rgba(108,99,255,0.02)',
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(108,99,255,0.06)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = idx % 2 === 0 ? 'transparent' : 'rgba(108,99,255,0.02)')}
                    >
                      <td style={{ padding: '7px 14px', maxWidth: 150 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{
                            fontSize: 9, fontWeight: 700, color: 'var(--color-brand-light)',
                            background: 'rgba(108,99,255,0.12)', borderRadius: 4,
                            padding: '1px 5px', flexShrink: 0,
                          }}>
                            #{idx + 1}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <p style={{
                              fontWeight: 600, color: 'var(--color-text-primary)',
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {negocio.nombre_comercial}
                            </p>
                            <div style={{ height: 3, borderRadius: 2, background: 'var(--color-bg-elevated)', marginTop: 2, width: '100%' }}>
                              <div style={{
                                height: '100%', borderRadius: 2,
                                background: 'linear-gradient(90deg, var(--color-brand), var(--color-info))',
                                width: `${pct}%`, transition: 'width 0.6s ease',
                              }} />
                            </div>
                          </div>
                        </div>
                      </td>
                      {COLS.map((col) => (
                        <td key={col.key} style={{
                          padding: '7px 10px', textAlign: 'right',
                          fontWeight: sortKey === col.key ? 700 : 500,
                          color: sortKey === col.key ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                          whiteSpace: 'nowrap',
                        }}>
                          {col.format(negocio[col.key])}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {!loading && !error && (
        <div style={{ padding: '4px 14px', flexShrink: 0, borderTop: '1px solid var(--color-border)' }}>
          <p style={{ fontSize: 9, color: 'var(--color-text-disabled)' }}>
            Datos en vivo · /api/metrics/negocios · Clic en columna para ordenar
          </p>
        </div>
      )}
    </div>
  );
}
