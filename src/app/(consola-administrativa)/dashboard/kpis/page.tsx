'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Badge } from '@/widgets/Badge';
import { fetchMetricasNegocios } from '@/lib/api';
import type { MetricasNegocio, PaginatedMetricasNegocioResponse } from '@/lib/types';

// ─── Helpers ─────────────────────────────────────────────────
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(value);
}

function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function formatSecondsToHours(secs: number): string {
  if (!secs) return '0h';
  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

// ─── Skeleton Table ───────────────────────────────────────────
function SkeletonTable({ rows = 6, cols = 7 }: { rows?: number; cols?: number }) {
  return (
    <div className="glass-card overflow-hidden">
      <div className="px-5 py-4 flex gap-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="skeleton-shimmer h-3 flex-1" style={{ maxWidth: i === 0 ? 120 : 80 }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className="px-5 py-4 flex gap-4"
          style={{ borderBottom: '1px solid var(--color-border-subtle)', opacity: 1 - r * 0.12 }}
        >
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="skeleton-shimmer h-3 flex-1" style={{ maxWidth: c === 0 ? 120 : 80, animationDelay: `${(r * cols + c) * 50}ms` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function KpisPage() {
  // ── Data state ──
  const [data, setData] = useState<PaginatedMetricasNegocioResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Filters ──
  const [filterDesde, setFilterDesde] = useState<string>('');
  const [filterHasta, setFilterHasta] = useState<string>('');
  
  // ── Pagination ──
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  // ── Fetch data ──
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchMetricasNegocios(currentPage, PAGE_SIZE, filterDesde || undefined, filterHasta || undefined);
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar métricas de negocios.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, filterDesde, filterHasta]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterDesde, filterHasta]);

  const selectClass = 'bg-surface-elevated text-text-primary border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all';

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Dashboard KPIs — Ranking de Negocios</h2>
          <p className="text-sm text-text-muted mt-0.5">
            Métricas de desempeño (Tiempo de ciclo, ingresos y conversiones) consolidadas por proveedor.
          </p>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div
          className="flex items-center gap-3 p-3 rounded-xl text-sm"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: 'var(--color-danger)' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
            <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)} className="text-danger hover:text-white transition-colors">✕</button>
        </div>
      )}

      {/* Filters bar */}
      <div className="glass-card p-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-text-muted shrink-0">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span className="text-xs font-medium">Filtros:</span>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-text-muted">Desde:</label>
          <input type="date" value={filterDesde} onChange={(e) => setFilterDesde(e.target.value)} className={`${selectClass} text-xs`} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-text-muted">Hasta:</label>
          <input type="date" value={filterHasta} onChange={(e) => setFilterHasta(e.target.value)} className={`${selectClass} text-xs`} />
        </div>

        {(filterDesde || filterHasta) && (
          <button
            onClick={() => { setFilterDesde(''); setFilterHasta(''); }}
            className="text-xs text-brand-light hover:text-brand transition-colors font-medium"
          >
            Limpiar fechas
          </button>
        )}

        {data && (
          <span className="text-xs text-text-muted ml-auto shrink-0">
            Total negocios: {data.total}
          </span>
        )}
      </div>

      {/* Data Table */}
      {loading && !data ? (
        <SkeletonTable rows={8} cols={7} />
      ) : data?.items.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <div className="flex justify-center mb-4">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-text-disabled">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </div>
          <p className="text-text-muted text-sm font-medium">No se encontraron métricas de negocios.</p>
          <p className="text-text-disabled text-xs mt-1">Intenta ajustar el rango de fechas.</p>
        </div>
      ) : data ? (
        <div className="glass-card overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--color-border)' }}>
            <p className="text-sm font-semibold text-text-primary">
              Desempeño Operativo por Proveedor
            </p>
            <Badge variant="info" size="sm" dot={false}>
              GET /api/metrics/negocios
            </Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">ID</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">Negocio</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">Ventas / Ofertas</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">Conversión</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">T. Ciclo Promedio</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">Ingresos</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">Ticket Prom.</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">T. Respuesta</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row: MetricasNegocio) => (
                  <tr key={row.proveedor_id} className="table-row-hover" style={{ borderBottom: '1px solid var(--color-border-subtle)' }}>
                    <td className="px-5 py-3 text-sm font-mono text-text-muted">#{row.proveedor_id}</td>
                    <td className="px-5 py-3 text-sm font-medium text-text-primary max-w-[200px] truncate">{row.nombre_comercial || 'Sin Nombre'}</td>
                    <td className="px-5 py-3 text-sm text-text-secondary">
                      {row.ventas_completadas} / {row.total_ofertas_creadas}
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={row.tasa_conversion_ofertas > 0.5 ? 'success' : row.tasa_conversion_ofertas > 0.2 ? 'warning' : 'neutral'} size="sm">
                        {formatPercentage(row.tasa_conversion_ofertas)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-sm text-text-secondary whitespace-nowrap">
                      {formatSecondsToHours(row.tiempo_ciclo_promedio_segundos)}
                    </td>
                    <td className="px-5 py-3 text-sm text-text-primary font-medium">
                      {formatCurrency(row.ingresos_totales)}
                    </td>
                    <td className="px-5 py-3 text-sm text-text-secondary">
                      {formatCurrency(row.ticket_promedio)}
                    </td>
                    <td className="px-5 py-3 text-sm text-text-secondary whitespace-nowrap">
                      {formatSecondsToHours(row.tiempo_respuesta_promedio_segundos)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.total_pages > 1 && (
            <div className="px-5 py-3 flex items-center justify-between" style={{ borderTop: '1px solid var(--color-border)' }}>
              <p className="text-xs text-text-muted">
                Página {data.page} de {data.total_pages} · Mostrando {data.items.length} negocios
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={data.page === 1 || loading}
                  className="px-2 py-1 text-xs rounded transition-colors disabled:opacity-30 text-text-muted hover:text-text-primary hover:bg-surface-hover"
                >
                  «
                </button>
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={data.page === 1 || loading}
                  className="px-2 py-1 text-xs rounded transition-colors disabled:opacity-30 text-text-muted hover:text-text-primary hover:bg-surface-hover"
                >
                  ‹
                </button>
                <span className="px-3 py-1 text-xs text-white font-semibold rounded" style={{ background: 'linear-gradient(135deg, rgba(108,99,255,0.4), rgba(56,189,248,0.2))', border: '1px solid rgba(108,99,255,0.3)' }}>
                  {data.page}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(data.total_pages, p + 1))}
                  disabled={data.page === data.total_pages || loading}
                  className="px-2 py-1 text-xs rounded transition-colors disabled:opacity-30 text-text-muted hover:text-text-primary hover:bg-surface-hover"
                >
                  ›
                </button>
                <button
                  onClick={() => setCurrentPage(data.total_pages)}
                  disabled={data.page === data.total_pages || loading}
                  className="px-2 py-1 text-xs rounded transition-colors disabled:opacity-30 text-text-muted hover:text-text-primary hover:bg-surface-hover"
                >
                  »
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
