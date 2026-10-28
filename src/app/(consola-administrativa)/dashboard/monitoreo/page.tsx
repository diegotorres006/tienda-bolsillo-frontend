'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Badge } from '@/widgets/Badge';
import { pingServer, fetchBancos } from '@/lib/api';

// ─── Types ───────────────────────────────────────────────────
interface PingRecord {
  timestamp: Date;
  latencyMs: number;
  ok: boolean;
}

interface DbHealthStatus {
  ok: boolean;
  latencyMs: number;
  recordCount: number;
  lastChecked: Date | null;
}

// ─── Helpers ─────────────────────────────────────────────────
function fmtTime(d: Date) {
  return d.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function latencyColor(ms: number, ok: boolean): string {
  if (!ok) return 'var(--color-danger)';
  if (ms < 300) return 'var(--color-success)';
  if (ms < 800) return 'var(--color-warning)';
  return 'var(--color-danger)';
}

// ─── Latency Sparkline (SVG) ──────────────────────────────────
function LatencySparkline({ records }: { records: PingRecord[] }) {
  if (records.length < 2) return null;

  const width = 700;
  const height = 180;
  const padTop = 20;
  const padBottom = 30;
  const padLeft = 50;
  const padRight = 20;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const latencies = records.map((r) => r.latencyMs);
  const maxL = Math.max(...latencies, 500);
  const minL = 0;
  const rangeL = maxL - minL || 1;

  const points = records.map((r, i) => ({
    x: padLeft + (i / (records.length - 1)) * chartW,
    y: padTop + chartH - ((r.latencyMs - minL) / rangeL) * chartH,
    ok: r.ok,
    latencyMs: r.latencyMs,
    time: fmtTime(r.timestamp),
  }));

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const fillPath = `M${points[0].x},${points[0].y} ${points.slice(1).map((p) => `L${p.x},${p.y}`).join(' ')} L${points[points.length - 1].x},${padTop + chartH} L${points[0].x},${padTop + chartH} Z`;

  // Grid lines
  const gridCount = 4;
  const gridLines = Array.from({ length: gridCount + 1 }).map((_, i) => {
    const val = minL + (rangeL / gridCount) * i;
    const y = padTop + chartH - ((val - minL) / rangeL) * chartH;
    return { val: Math.round(val), y };
  });

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="overflow-visible">
      <defs>
        <linearGradient id="latency-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6C63FF" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#6C63FF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Grid */}
      {gridLines.map((g, i) => (
        <g key={i}>
          <line x1={padLeft} y1={g.y} x2={padLeft + chartW} y2={g.y} stroke="var(--color-border-subtle)" strokeWidth="1" strokeDasharray={i === 0 ? '0' : '4,4'} />
          <text x={padLeft - 8} y={g.y + 4} textAnchor="end" fontSize="9" fill="rgba(148,163,184,0.6)">{g.val}ms</text>
        </g>
      ))}

      {/* Fill area */}
      <path d={fillPath} fill="url(#latency-fill)" />

      {/* Line */}
      <polyline points={polyline} fill="none" stroke="#6C63FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Data points */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={3} fill={p.ok ? '#6C63FF' : '#EF4444'} stroke={p.ok ? 'rgba(108,99,255,0.3)' : 'rgba(239,68,68,0.3)'} strokeWidth="2" />
          {/* Labels for last few points */}
          {i >= points.length - 5 && (
            <text x={p.x} y={height - 4} textAnchor="middle" fontSize="8" fill="rgba(148,163,184,0.5)">{p.time}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

// ─── Service Probe Card ───────────────────────────────────────
function ProbeCard({
  title,
  description,
  icon,
  status,
  latencyMs,
  detail,
  lastChecked,
  pulsing,
}: {
  title: string;
  description: string;
  icon: string;
  status: 'ok' | 'error' | 'loading';
  latencyMs: number | null;
  detail: string;
  lastChecked: Date | null;
  pulsing?: boolean;
}) {
  const statusColor = status === 'ok' ? 'var(--color-success)' : status === 'error' ? 'var(--color-danger)' : 'var(--color-text-muted)';

  return (
    <div
      className="glass-card p-5 flex flex-col gap-3"
      style={{ borderLeft: `3px solid ${statusColor}` }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0"
            style={{
              background: status === 'ok'
                ? 'rgba(34,197,94,0.15)'
                : status === 'error'
                  ? 'rgba(239,68,68,0.15)'
                  : 'var(--color-bg-elevated)',
            }}
          >
            {status === 'loading' ? (
              <div className="w-5 h-5 rounded-full border-2 border-brand border-t-transparent animate-spin" />
            ) : (
              <span>{icon}</span>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary">{title}</p>
            <p className="text-[10px] text-text-muted">{description}</p>
          </div>
        </div>
        <Badge
          variant={status === 'ok' ? 'success' : status === 'error' ? 'danger' : 'neutral'}
          size="sm"
          dot={false}
        >
          {status === 'ok' ? 'Operacional' : status === 'error' ? 'Caído' : 'Verificando...'}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="p-2.5 rounded-lg" style={{ background: 'var(--color-bg-base)' }}>
          <p className="text-[10px] text-text-muted">Latencia</p>
          <p className="text-sm font-bold" style={{ color: latencyMs !== null ? latencyColor(latencyMs, status === 'ok') : 'var(--color-text-muted)' }}>
            {latencyMs !== null ? `${latencyMs}ms` : '—'}
          </p>
        </div>
        <div className="p-2.5 rounded-lg" style={{ background: 'var(--color-bg-base)' }}>
          <p className="text-[10px] text-text-muted">Detalle</p>
          <p className="text-xs font-semibold text-text-primary">{detail}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {pulsing && <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse shrink-0" />}
        <p className="text-[9px] text-text-disabled">
          {lastChecked ? `Último chequeo: ${fmtTime(lastChecked)}` : 'Sin verificar aún'}
        </p>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function MonitoreoPage() {
  const PING_INTERVAL = 30_000; // 30 seconds
  const MAX_RECORDS = 60;

  // ── State ──
  const [pingHistory, setPingHistory] = useState<PingRecord[]>([]);
  const [dbHealth, setDbHealth] = useState<DbHealthStatus>({ ok: false, latencyMs: 0, recordCount: 0, lastChecked: null });
  const [isPinging, setIsPinging] = useState(false);
  const [isCheckingDb, setIsCheckingDb] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Ping handler ──
  const executePing = useCallback(async () => {
    setIsPinging(true);
    const result = await pingServer();
    const record: PingRecord = {
      timestamp: new Date(),
      latencyMs: result.latencyMs,
      ok: result.ok,
    };
    setPingHistory((prev) => [...prev.slice(-(MAX_RECORDS - 1)), record]);
    setIsPinging(false);
  }, []);

  // ── DB Health check ──
  const checkDbHealth = useCallback(async () => {
    setIsCheckingDb(true);
    const start = performance.now();
    try {
      const data = await fetchBancos();
      const latencyMs = Math.round(performance.now() - start);
      setDbHealth({
        ok: true,
        latencyMs,
        recordCount: Array.isArray(data) ? data.length : 0,
        lastChecked: new Date(),
      });
    } catch {
      const latencyMs = Math.round(performance.now() - start);
      setDbHealth({
        ok: false,
        latencyMs,
        recordCount: 0,
        lastChecked: new Date(),
      });
    }
    setIsCheckingDb(false);
  }, []);

  // ── Run both on mount ──
  useEffect(() => {
    executePing();
    checkDbHealth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Auto-refresh interval ──
  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(() => {
        executePing();
        checkDbHealth();
      }, PING_INTERVAL);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefresh, executePing, checkDbHealth]);

  // ── Derived stats ──
  const lastPing = pingHistory.length > 0 ? pingHistory[pingHistory.length - 1] : null;
  const avgLatency = pingHistory.length > 0
    ? Math.round(pingHistory.reduce((s, r) => s + r.latencyMs, 0) / pingHistory.length)
    : 0;
  const successRate = pingHistory.length > 0
    ? Math.round((pingHistory.filter((r) => r.ok).length / pingHistory.length) * 100)
    : 0;
  const allOk = (lastPing?.ok ?? false) && dbHealth.ok;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Monitoreo del Servicio</h2>
          <p className="text-sm text-text-muted mt-0.5">Medidor de latencia y sondas de salud en tiempo real contra el servidor backend.</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Auto-refresh toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <div
              className="relative w-9 h-5 rounded-full transition-colors duration-200"
              style={{ background: autoRefresh ? 'var(--color-success)' : 'var(--color-bg-elevated)', border: '1px solid var(--color-border)' }}
              onClick={() => setAutoRefresh(!autoRefresh)}
            >
              <div
                className="absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform duration-200"
                style={{ transform: autoRefresh ? 'translateX(18px)' : 'translateX(2px)' }}
              />
            </div>
            <span className="text-xs text-text-muted">Auto (30s)</span>
          </label>
          {/* Manual ping */}
          <button
            onClick={() => { executePing(); checkDbHealth(); }}
            disabled={isPinging}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all text-text-muted hover:text-text-primary disabled:opacity-50"
            style={{ background: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}
            title="Ejecutar ping manual"
          >
            <svg
              width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              className={isPinging ? 'animate-spin' : ''}
            >
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
            </svg>
            Ping Ahora
          </button>
        </div>
      </div>

      {/* Global status banner */}
      <div
        className="rounded-xl p-4 flex items-center gap-4"
        style={{
          background: allOk
            ? 'linear-gradient(135deg, rgba(34,197,94,0.1), rgba(34,197,94,0.05))'
            : 'linear-gradient(135deg, rgba(239,68,68,0.1), rgba(239,68,68,0.05))',
          border: `1px solid ${allOk ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.25)'}`,
        }}
      >
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0"
          style={{
            background: allOk ? 'var(--color-success)' : 'var(--color-danger)',
            boxShadow: `0 0 16px ${allOk ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)'}`,
          }}
        >
          {isPinging ? (
            <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : allOk ? '✓' : '!'}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-text-primary text-sm">
            {isPinging && pingHistory.length === 0
              ? 'Verificando conexión con el servidor...'
              : allOk
                ? 'Servidor y Base de Datos operacionales'
                : 'Se detectaron problemas de conectividad'}
          </p>
          <p className="text-xs text-text-muted">
            {pingHistory.length > 0
              ? `${pingHistory.length} muestras · Promedio: ${avgLatency}ms · Éxito: ${successRate}%`
              : 'Esperando primer ping...'}
            {autoRefresh && <span className="ml-2">· 🔄 Auto-refresh cada 30s</span>}
          </p>
        </div>
        {lastPing && (
          <div className="text-right shrink-0">
            <p className="text-2xl font-bold font-mono" style={{ color: latencyColor(lastPing.latencyMs, lastPing.ok) }}>
              {lastPing.latencyMs}<span className="text-xs text-text-muted ml-0.5">ms</span>
            </p>
            <p className="text-[10px] text-text-disabled">{fmtTime(lastPing.timestamp)}</p>
          </div>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Última Latencia', value: lastPing ? `${lastPing.latencyMs}ms` : '—', color: lastPing ? latencyColor(lastPing.latencyMs, lastPing.ok) : 'var(--color-text-muted)', icon: '⚡' },
          { label: 'Promedio', value: pingHistory.length > 0 ? `${avgLatency}ms` : '—', color: '#38BDF8', icon: '📊' },
          { label: 'Tasa de Éxito', value: pingHistory.length > 0 ? `${successRate}%` : '—', color: successRate >= 95 ? 'var(--color-success)' : 'var(--color-warning)', icon: '✅' },
          { label: 'Muestras', value: `${pingHistory.length}`, color: '#6C63FF', icon: '📈' },
        ].map((card) => (
          <div key={card.label} className="glass-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm">{card.icon}</span>
              <span className="text-[10px] text-text-muted font-medium uppercase tracking-wider">{card.label}</span>
            </div>
            <p className="text-xl font-bold font-mono" style={{ color: card.color }}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Service probes grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ProbeCard
          title="API Python / FastAPI"
          description="Servidor web principal — Petición GET al endpoint raíz"
          icon="🌐"
          status={isPinging && pingHistory.length === 0 ? 'loading' : lastPing?.ok ? 'ok' : lastPing ? 'error' : 'loading'}
          latencyMs={lastPing?.latencyMs ?? null}
          detail={lastPing?.ok ? 'Respondiendo OK' : lastPing ? 'Sin respuesta' : 'Esperando...'}
          lastChecked={lastPing?.timestamp ?? null}
          pulsing={autoRefresh && !!lastPing?.ok}
        />
        <ProbeCard
          title="PostgreSQL (via /api/bancos/)"
          description="Sonda de persistencia — Consulta a tabla de bancos"
          icon="🗄️"
          status={isCheckingDb && !dbHealth.lastChecked ? 'loading' : dbHealth.ok ? 'ok' : dbHealth.lastChecked ? 'error' : 'loading'}
          latencyMs={dbHealth.lastChecked ? dbHealth.latencyMs : null}
          detail={dbHealth.ok ? `${dbHealth.recordCount} registros` : dbHealth.lastChecked ? 'Conexión fallida' : 'Esperando...'}
          lastChecked={dbHealth.lastChecked}
          pulsing={autoRefresh && dbHealth.ok}
        />
      </div>

      {/* Latency history chart */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm font-semibold text-text-primary">Historial de Latencia</p>
            <p className="text-xs text-text-muted mt-0.5">Tiempo de respuesta del servidor en milisegundos</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 rounded-full" style={{ background: '#6C63FF' }} />
              <span className="text-text-muted">Latencia (ms)</span>
            </span>
          </div>
        </div>

        {pingHistory.length < 2 ? (
          <div className="flex flex-col items-center justify-center h-[180px] text-text-muted">
            <div className="w-8 h-8 rounded-full border-2 border-brand border-t-transparent animate-spin mb-3" />
            <p className="text-sm">Recopilando datos de latencia...</p>
            <p className="text-xs text-text-disabled mt-1">El gráfico aparecerá con 2+ muestras</p>
          </div>
        ) : (
          <LatencySparkline records={pingHistory} />
        )}
      </div>

      {/* Ping log table */}
      <div className="glass-card overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <div>
            <p className="text-sm font-semibold text-text-primary">Log de Pings</p>
            <p className="text-[10px] text-text-muted mt-0.5">{pingHistory.length} registros</p>
          </div>
          {pingHistory.length > 0 && (
            <button
              onClick={() => setPingHistory([])}
              className="text-xs text-text-muted hover:text-danger transition-colors"
            >
              Limpiar historial
            </button>
          )}
        </div>
        <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Timestamp', 'Estado', 'Latencia', 'Sonda'].map((h) => (
                  <th key={h} className="text-left px-5 py-3 text-[10px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap sticky top-0" style={{ background: 'var(--color-bg-surface)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...pingHistory].reverse().map((record, i) => (
                <tr key={i} className="table-row-hover" style={{ borderBottom: '1px solid var(--color-border-subtle)' }}>
                  <td className="px-5 py-2.5 text-text-disabled whitespace-nowrap">{fmtTime(record.timestamp)}</td>
                  <td className="px-5 py-2.5">
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded"
                      style={{
                        color: record.ok ? 'var(--color-success)' : 'var(--color-danger)',
                        background: record.ok ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: record.ok ? 'var(--color-success)' : 'var(--color-danger)' }} />
                      {record.ok ? 'OK' : 'FAIL'}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 font-semibold" style={{ color: latencyColor(record.latencyMs, record.ok) }}>
                    {record.latencyMs}ms
                  </td>
                  <td className="px-5 py-2.5 text-text-secondary">GET /</td>
                </tr>
              ))}
              {pingHistory.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-text-muted">
                    Esperando primer ping...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
