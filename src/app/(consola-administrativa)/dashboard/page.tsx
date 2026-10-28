'use client';

import dynamic from 'next/dynamic';
import React from 'react';

// ──────────────────────────────────────────────────────────────────────────────
// Dynamic import con ssr:false  →  evita Hydration Mismatch en Next.js.
// react-grid-layout usa window.requestAnimationFrame internamente y no puede
// ejecutarse en el servidor.
// ──────────────────────────────────────────────────────────────────────────────
const DashboardBuilder = dynamic(
  () => import('@/components/dashboard-builder/DashboardBuilder'),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
            style={{ background: 'var(--logo-gradient)' }}
          >
            TB
          </div>
          <div className="w-6 h-6 rounded-full border-2 border-brand border-t-transparent animate-spin" />
          <p className="text-sm text-text-muted">Cargando Dashboard…</p>
        </div>
      </div>
    ),
  }
);

export default function DashboardHome() {
  return <DashboardBuilder />;
}
