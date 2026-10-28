'use client';

/**
 * DashboardBuilder.tsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Prueba de Concepto: Constructor de Dashboards con DRAG & DROP real.
 *
 * Usamos react-grid-layout v1.4.4 con la API clásica:
 *   - WidthProvider(Responsive)  → detecta el ancho del contenedor
 *   - <ResponsiveReactGridLayout> → el grid que mueve los bloques con el mouse
 *
 * Importado dinámicamente (ssr:false) desde constructor/page.tsx para evitar
 * el Hydration Mismatch de Next.js con window.requestAnimationFrame.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import React, { useState, useCallback, useRef } from 'react';

// ── API CLÁSICA de react-grid-layout v1.x ─────────────────────────────────────
import { Responsive, WidthProvider } from 'react-grid-layout';
import type { Layout, Layouts } from 'react-grid-layout';

import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/lib/constants';
import { Badge } from '@/widgets/Badge';

// ── CSS OBLIGATORIOS — sin estos el drag/resize no se ve bien en pantalla ─────
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

// ── Widgets con datos REALES del backend (FastAPI) ────────────────────────────
import WidgetClientesActivos  from './widgets/WidgetClientesActivos';
import WidgetUsuariosInternos from './widgets/WidgetUsuariosInternos';
import WidgetDocsPendientes   from './widgets/WidgetDocsPendientes';
import WidgetTopNegocios      from './widgets/WidgetTopNegocios';

// ─────────────────────────────────────────────────────────────────────────────
// WidthProvider envuelve Responsive para que detecte el ancho del contenedor
// automáticamente. Esto reemplaza tener que pasar `width` manualmente.
// ─────────────────────────────────────────────────────────────────────────────
const ResponsiveReactGridLayout = WidthProvider(Responsive);

// ─────────────────────────────────────────────────────────────────────────────
// LAYOUT INICIAL
// Cada objeto define: i=clave, x/y=posición, w/h=tamaño (en unidades de grid)
// El grid tiene 12 columnas en "lg" y rowHeight=60px por defecto.
// ─────────────────────────────────────────────────────────────────────────────
const INITIAL_LAYOUTS: Layouts = {
  lg: [
    { i: 'real-clientes',  x: 0,  y: 0, w: 4, h: 5, minW: 3, minH: 4 },
    { i: 'real-usuarios',  x: 4,  y: 0, w: 4, h: 5, minW: 3, minH: 4 },
    { i: 'real-docs',      x: 8,  y: 0, w: 4, h: 5, minW: 3, minH: 4 },
    { i: 'real-negocios',  x: 0,  y: 5, w: 12, h: 8, minW: 6, minH: 6 },
  ],
  md: [
    { i: 'real-clientes',  x: 0, y: 0, w: 5,  h: 5, minW: 3, minH: 4 },
    { i: 'real-usuarios',  x: 5, y: 0, w: 5,  h: 5, minW: 3, minH: 4 },
    { i: 'real-docs',      x: 0, y: 5, w: 5,  h: 5, minW: 3, minH: 4 },
    { i: 'real-negocios',  x: 0, y: 10, w: 10, h: 8, minW: 6, minH: 6 },
  ],
  sm: [
    { i: 'real-clientes',  x: 0, y: 0, w: 6, h: 5, minW: 3, minH: 4 },
    { i: 'real-usuarios',  x: 0, y: 5, w: 6, h: 5, minW: 3, minH: 4 },
    { i: 'real-docs',      x: 0, y: 10, w: 6, h: 5, minW: 3, minH: 4 },
    { i: 'real-negocios',  x: 0, y: 15, w: 6, h: 8, minW: 3, minH: 6 },
  ],
};

type WidgetId =
  | 'real-clientes'
  | 'real-usuarios'
  | 'real-docs'
  | 'real-negocios';

const WIDGET_META: Record<WidgetId, { label: string; icon: string; isReal?: boolean }> = {
  // ── Datos REALES (backend) ────────────────────────────────────
  'real-clientes':  { label: 'Clientes Activos',     icon: '👥', isReal: true },
  'real-usuarios':  { label: 'Usuarios Internos',    icon: '🛡️', isReal: true },
  'real-docs':      { label: 'Docs. Pendientes',     icon: '📋', isReal: true },
  'real-negocios':  { label: 'Top Negocios (API)',   icon: '📡', isReal: true },
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function DashboardBuilder() {
  const { user } = useAuth();

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  const [layouts, setLayouts]       = useState<Layouts>(INITIAL_LAYOUTS);
  const [editMode, setEditMode]     = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [saved, setSaved]           = useState(false);
  const [hidden, setHidden]         = useState<Set<WidgetId>>(new Set());
  const saveTimer                   = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── react-grid-layout llama esto cada vez que el usuario mueve/redimensiona ─
  const onLayoutChange = useCallback(
    (_current: Layout[], all: Layouts) => setLayouts(all),
    []
  );

  const toggleHide = (id: WidgetId) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

  const handleSave = () => {
    setSaved(true);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSaved(false), 2200);
    // Aquí iría: fetch('/api/dashboard/layout', { method:'POST', body: JSON.stringify(layouts) })
  };

  const handleReset = () => {
    setLayouts(INITIAL_LAYOUTS);
    setHidden(new Set());
  };

  const renderContent = (id: WidgetId) => {
    switch (id) {
      // ── Datos REALES del backend (FastAPI) ─────────────────────
      case 'real-clientes':  return <WidgetClientesActivos />;
      case 'real-usuarios':  return <WidgetUsuariosInternos />;
      case 'real-docs':      return <WidgetDocsPendientes />;
      case 'real-negocios':  return <WidgetTopNegocios />;
    }
  };

  // Solo los widgets visibles van al grid
  const visibleIds = (Object.keys(WIDGET_META) as WidgetId[]).filter(
    (id) => !hidden.has(id)
  );

  // Filtramos el layout activo para solo incluir widgets visibles
  const filteredLayouts: Layouts = Object.fromEntries(
    Object.entries(layouts).map(([bp, items]) => [
      bp,
      items.filter((item) => visibleIds.includes(item.i as WidgetId)),
    ])
  );

  return (
    <div style={{ color: 'var(--color-text-primary)', minHeight: '100%', display: 'flex', flexDirection: 'column', gap: '32px' }}>

      {/* ══════════════════════════════════════════════════════════════════════
          WELCOME BANNER
          ══════════════════════════════════════════════════════════════════════ */}
      <div
        style={{
          borderRadius: '12px',
          padding: '24px',
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(56,189,248,0.08))',
          border: '1px solid rgba(108,99,255,0.2)',
        }}
      >
        <div
          style={{
            position: 'absolute', top: 0, right: 0, width: '256px', height: '256px', borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(108,99,255,0.12) 0%, transparent 70%)',
            transform: 'translate(30%, -30%)', pointerEvents: 'none'
          }}
        />
        <div style={{ position: 'relative', zIndex: 10 }}>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', marginBottom: '4px' }}>{greeting()},</p>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--color-text-primary)', marginBottom: '8px' }}>
            {user?.fullName} 👋
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>{user?.department} ·</span>
            {user && (
              <Badge variant="brand" size="sm">
                {ROLE_LABELS[user.role]}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          TOOLBAR
          ══════════════════════════════════════════════════════════════════════ */}
      <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '12px 16px',
            marginBottom: 16,
            borderRadius: 12,
            background: 'var(--color-bg-surface)',
            border: '1px solid var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          {/* ── Título ─────────────────────────────────────────────────────── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'var(--logo-gradient)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="white" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="14" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/>
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-text-primary)' }}>
                Dashboard
              </div>
            </div>
          {editMode && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '2px 8px', borderRadius: 999, fontSize: 10, fontWeight: 700,
              background: 'rgba(108,99,255,0.15)', color: 'var(--color-brand-light)',
              letterSpacing: '0.04em',
            }}>
              <span style={{
                display: 'inline-block', width: 6, height: 6,
                borderRadius: '50%', background: 'var(--color-brand)',
                animation: 'pulseDot 2s ease-in-out infinite',
              }}/>
              MODO EDICIÓN
            </span>
          )}
        </div>

        {/* ── Botones de visibilidad de widgets ──────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {editMode && (Object.entries(WIDGET_META) as [WidgetId, { label: string; icon: string; isReal?: boolean }][]).map(
            ([id, meta]) => {
              const isVisible = !hidden.has(id);
              return (
                <button
                  key={id}
                  onClick={() => toggleHide(id)}
                  title={isVisible ? `Ocultar ${meta.label}` : `Mostrar ${meta.label}`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 4,
                    padding: '4px 10px', borderRadius: 8, fontSize: 11,
                    fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
                    background: isVisible
                      ? (meta.isReal ? 'rgba(34,197,94,0.15)' : 'rgba(108,99,255,0.18)')
                      : 'var(--color-bg-elevated)',
                    border: `1px solid ${isVisible
                      ? (meta.isReal ? 'rgba(34,197,94,0.4)' : 'rgba(108,99,255,0.45)')
                      : 'var(--color-border)'}`,
                    color: isVisible
                      ? (meta.isReal ? 'var(--color-success)' : 'var(--color-brand-light)')
                      : 'var(--color-text-muted)',
                    opacity: isVisible ? 1 : 0.7,
                  }}
                >
                  <span>{meta.icon}</span>
                  <span>{meta.label}</span>
                  {meta.isReal && isVisible && (
                    <span style={{
                      fontSize: 8, fontWeight: 800, letterSpacing: '0.04em',
                      padding: '1px 4px', borderRadius: 4,
                      background: 'rgba(34,197,94,0.2)', color: 'var(--color-success)',
                    }}>LIVE</span>
                  )}
                </button>
              );
            }
          )}

          <div style={{ width: 1, height: 20, background: 'var(--color-border)', margin: '0 4px' }} />

          {/* Editar / Vista previa */}
          <button
            onClick={() => setEditMode((e) => !e)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 12px', borderRadius: 8, fontSize: 12,
              fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
              background: editMode ? 'rgba(108,99,255,0.15)' : 'var(--color-bg-elevated)',
              border: `1px solid ${editMode ? 'rgba(108,99,255,0.4)' : 'var(--color-border)'}`,
              color: editMode ? 'var(--color-brand-light)' : 'var(--color-text-muted)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5">
              {editMode
                ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/></>
                : <path d="M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>}
            </svg>
            {editMode ? 'Vista previa' : 'Editar layout'}
          </button>

          {/* Reset */}
          <button
            onClick={handleReset}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 12px', borderRadius: 8, fontSize: 12,
              fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5">
              <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            Reset
          </button>

          {/* Guardar */}
          <button
            onClick={handleSave}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 14px', borderRadius: 8, fontSize: 12,
              fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s',
              background: saved ? 'rgba(34,197,94,0.18)' : 'var(--color-brand)',
              border: `1px solid ${saved ? 'rgba(34,197,94,0.4)' : 'rgba(108,99,255,0.5)'}`,
              color: saved ? 'var(--color-success)' : 'white',
              boxShadow: saved ? 'none' : 'var(--shadow-brand)',
            }}
          >
            {saved ? (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5">
                  <path d="M20 6L9 17l-5-5"/>
                </svg>
                Guardado
              </>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5">
                  <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
                  <polyline points="17 21 17 13 7 13 7 21"/>
                  <polyline points="7 3 7 8 15 8"/>
                </svg>
                Guardar layout
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Hint bar (solo en modo edición) ──────────────────────────────── */}
      {editMode && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 16px', marginBottom: 12, borderRadius: 10,
          background: 'rgba(56,189,248,0.07)',
          border: '1px solid rgba(56,189,248,0.18)',
          color: 'var(--color-info)', fontSize: 12,
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>
            <strong>Arrastra</strong> los bloques por la barra superior del widget ·{' '}
            <strong>Redimensiona</strong> desde la esquina inferior derecha (▪) ·{' '}
            <strong>Oculta/muestra</strong> bloques con los botones de arriba
          </span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          GRID CON DRAG & DROP REAL
          ══════════════════════════════════════════════════════════════════════
          ResponsiveReactGridLayout = WidthProvider(Responsive) de react-grid-layout
          - draggableHandle: solo el encabezado de cada widget es el "handle" de arrastre
          - resizeHandles: permite redimensionar desde abajo-derecha
          - layouts: estado mutable que se actualiza en onLayoutChange
          ══════════════════════════════════════════════════════════════════════ */}
      <div className={isDragging ? 'is-dragging' : ''}>
        <ResponsiveReactGridLayout
          className="layout"
          layouts={filteredLayouts}
          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
          cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
          rowHeight={60}
          margin={[14, 14]}
          containerPadding={[0, 0]}
          onLayoutChange={onLayoutChange}
          onDragStart={() => setIsDragging(true)}
          onDragStop={() => setIsDragging(false)}
          isDraggable={editMode}
          isResizable={editMode}
          draggableHandle=".drag-handle"
          resizeHandles={['se']}
          compactType="vertical"
          preventCollision={false}
          useCSSTransforms={true}
        >
          {visibleIds.map((id) => (
            // react-grid-layout necesita exactamente un div externo con el key
            <div key={id} className="rgl-item">
              <WidgetCard
                id={id}
                label={WIDGET_META[id].label}
                icon={WIDGET_META[id].icon}
                editMode={editMode}
                onClose={() => toggleHide(id)}
              >
                {renderContent(id)}
              </WidgetCard>
            </div>
          ))}
        </ResponsiveReactGridLayout>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WidgetCard — contenedor visual de cada bloque
// El <div className="drag-handle"> es el área de agarre para mover el bloque.
// ─────────────────────────────────────────────────────────────────────────────
interface WidgetCardProps {
  id: string;
  label: string;
  icon: string;
  editMode: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

function WidgetCard({ id, label, icon, editMode, onClose, children }: WidgetCardProps) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
      borderRadius: 14,
      background: 'var(--color-bg-surface)',
      border: `1px solid ${editMode ? 'rgba(108,99,255,0.28)' : 'var(--color-border)'}`,
      boxShadow: editMode
        ? '0 0 0 1px rgba(108,99,255,0.06), var(--shadow-md)'
        : 'var(--shadow-sm)',
      transition: 'border-color 0.2s, box-shadow 0.2s',
    }}>

      {/* ── Drag Handle — barra superior del widget ────────────────────── */}
      <div
        className={editMode ? 'drag-handle' : ''}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '7px 12px',
          background: editMode
            ? 'rgba(108,99,255,0.07)'
            : 'var(--color-bg-elevated)',
          borderBottom: `1px solid ${editMode ? 'rgba(108,99,255,0.14)' : 'var(--color-border)'}`,
          cursor: editMode ? 'grab' : 'default',
          userSelect: 'none',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          {/* Ícono de arrastre (solo en edición) */}
          {editMode && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"
              style={{ color: 'var(--color-brand-light)', opacity: 0.75, flexShrink: 0 }}>
              {/* Seis puntos tipo "grip" */}
              <circle cx="8.5" cy="7"  r="1.4"/>
              <circle cx="8.5" cy="12" r="1.4"/>
              <circle cx="8.5" cy="17" r="1.4"/>
              <circle cx="15.5" cy="7"  r="1.4"/>
              <circle cx="15.5" cy="12" r="1.4"/>
              <circle cx="15.5" cy="17" r="1.4"/>
            </svg>
          )}
          <span style={{ fontSize: 11, color: 'var(--color-text-muted)', marginRight: 2 }}>
            {icon}
          </span>
          <span style={{
            fontSize: 11, fontWeight: 600, letterSpacing: '0.03em',
            color: editMode ? 'var(--color-brand-light)' : 'var(--color-text-secondary)',
            textTransform: 'uppercase',
          }}>
            {label}
          </span>
        </div>

        {/* Botón cerrar (solo en edición) */}
        {editMode && (
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            title="Ocultar widget"
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 20, height: 20, borderRadius: 6, border: 'none',
              background: 'transparent', cursor: 'pointer',
              color: 'var(--color-danger)', opacity: 0.6, transition: 'opacity 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.6')}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
      </div>

      {/* ── Contenido del widget ────────────────────────────────────────── */}
      <div style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
        {children}
      </div>
    </div>
  );
}
