'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/widgets/Button';
import { Badge } from '@/widgets/Badge';
import { Input } from '@/widgets/Input';
import { ConfirmModal } from '@/widgets/Modal';
import {
  IDENTITY_STATUS_LABELS,
  IDENTITY_STATUS_BADGE,
  ID_TYPE_LABELS,
} from '@/lib/constants';
import {
  fetchIdentityUpdatesAll,
  fetchIdentityUpdatesPending,
  approveIdentityUpdate,
  rejectIdentityUpdate,
  fetchCustomerProfile,
  fetchProviderProfile,
  getDocumentDownloadUrl,
  TOKEN_KEY,
  forgotPassword,
  resetPassword,
} from '@/lib/api';
import { useRouter } from 'next/navigation';
import type { IdentityUpdateRecord, IdentityUpdateStatus } from '@/lib/types';

// ─── Types ───────────────────────────────────────────────────
type TabKey = 'ALL' | 'CUSTOMER' | 'PROVIDER';

/** Map of userId → display name, enriched from profile endpoints */
type NameMap = Record<string, string>;

// ─── Helpers ─────────────────────────────────────────────────
function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function fmtDateTime(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-EC', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function isProvider(rec: IdentityUpdateRecord): boolean {
  return rec.proveedor_id !== null && rec.proveedor_id !== undefined;
}

function isCustomer(rec: IdentityUpdateRecord): boolean {
  return rec.cliente_id !== null && rec.cliente_id !== undefined;
}

function getUserTypeLabel(rec: IdentityUpdateRecord): { icon: string; label: string; subId: string } {
  if (isProvider(rec)) return { icon: '🏪', label: 'Comercio / Socio', subId: `Proveedor #${rec.proveedor_id}` };
  return { icon: '🧑', label: 'Cliente Final', subId: `Cliente #${rec.cliente_id}` };
}

function getIdTypeLabel(rec: IdentityUpdateRecord): string {
  if (isProvider(rec)) return 'RUC';
  return ID_TYPE_LABELS[rec.pre_tipo_identificacion ?? ''] ?? rec.pre_tipo_identificacion ?? '—';
}

function getIdNumber(rec: IdentityUpdateRecord): string {
  if (isProvider(rec)) return rec.pre_ruc ?? rec.pre_numero_identificacion ?? '—';
  return rec.pre_numero_identificacion ?? '—';
}

function getNameKey(rec: IdentityUpdateRecord): string {
  if (isProvider(rec)) return `prov-${rec.proveedor_id}`;
  return `cli-${rec.cliente_id}`;
}

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '??';
}

// ─── Skeleton Row ────────────────────────────────────────────
function SkeletonRow({ cols }: { cols: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3.5">
          <div className="h-4 rounded-md animate-pulse" style={{
            background: 'linear-gradient(90deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 100%)',
            width: i === 0 ? '200px' : i === cols - 1 ? '90px' : '110px',
          }} />
        </td>
      ))}
    </tr>
  );
}

// ─── Toast ────────────────────────────────────────────────────
function ActionToast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 5000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl" style={{
      background: type === 'success' ? 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(56,189,248,0.1))' : 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(245,158,11,0.1))',
      border: `1px solid ${type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
      backdropFilter: 'blur(20px)', animation: 'slideInRight 0.4s ease',
    }}>
      <span className="text-2xl">{type === 'success' ? '✅' : '❌'}</span>
      <p className="text-sm font-medium text-text-primary">{message}</p>
      <button onClick={onClose} className="ml-2 text-text-muted hover:text-text-primary transition-colors text-lg leading-none">×</button>
      <style>{`@keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>
    </div>
  );
}

// ─── Error Banner ─────────────────────────────────────────────
function ErrorBanner({ message, onRetry, retrying }: { message: string; onRetry: () => void; retrying: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 rounded-xl" style={{
      background: 'linear-gradient(135deg, rgba(239,68,68,0.08), rgba(245,158,11,0.05))',
      border: '1px solid rgba(239,68,68,0.25)',
    }}>
      <div className="flex items-center gap-3">
        <span className="text-xl">⚠️</span>
        <div>
          <p className="text-sm font-semibold" style={{ color: '#EF4444' }}>Error al cargar datos</p>
          <p className="text-xs text-text-muted">{message}</p>
        </div>
      </div>
      <Button variant="danger" size="sm" onClick={onRetry} loading={retrying}>Reintentar</Button>
    </div>
  );
}

// ─── Management Modal ─────────────────────────────────────────
function ManagementModal({
  record,
  nameMap,
  isOpen,
  onClose,
  onApprove,
  onReject,
  actionLoading,
  isReadOnly,
}: {
  record: IdentityUpdateRecord | null;
  nameMap: NameMap;
  isOpen: boolean;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  actionLoading: boolean;
  isReadOnly: boolean;
}) {
  const router = useRouter();
  const [resetStep, setResetStep] = useState<'idle' | 'email_input' | 'code_sent'>('idle');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // Reset local state when record changes
  useEffect(() => {
    setResetStep('idle');
    setResetEmail('');
    setResetCode('');
    setResetNewPassword('');
    setResetError(null);
  }, [record?.id]);

  if (!isOpen || !record) return null;

  const isProv = isProvider(record);
  const userType = getUserTypeLabel(record);
  const displayName = nameMap[getNameKey(record)] || userType.label;
  const idValue = isProv ? record.proveedor_id : record.cliente_id;
  const isPending = record.estado === 'PENDIENTE';

  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;

  const handleSendResetCode = async () => {
    if (!resetEmail.trim()) {
      setResetError('Por favor ingresa el correo del usuario.');
      return;
    }
    setResetLoading(true);
    setResetError(null);
    try {
      await forgotPassword(resetEmail.trim());
      setResetStep('code_sent');
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Error al enviar código.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!resetEmail.trim() || !resetCode.trim() || !resetNewPassword.trim()) {
      setResetError('Completa todos los campos.');
      return;
    }
    setResetLoading(true);
    setResetError(null);
    try {
      await resetPassword({ email: resetEmail.trim(), code: resetCode.trim(), new_password: resetNewPassword.trim() });
      setResetStep('idle');
      alert('Contraseña restablecida exitosamente.');
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Error al restablecer contraseña.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ animation: 'fadeIn 0.2s ease' }}>
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div
        className="relative w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
        style={{
          background: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          animation: 'slideUp 0.3s ease',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4" style={{ borderBottom: '1px solid var(--color-border-subtle)' }}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-xl"
                style={{
                  background: isProv
                    ? 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(239,68,68,0.1))'
                    : 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(56,189,248,0.1))',
                  border: `1px solid ${isProv ? 'rgba(245,158,11,0.25)' : 'rgba(108,99,255,0.25)'}`,
                }}
              >
                {userType.icon}
              </div>
              <div>
                <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
                  {displayName}
                  <span className="font-mono text-xs bg-black/20 text-text-secondary px-2 py-0.5 rounded-md border border-border/50">
                    ID: {idValue}
                  </span>
                </h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <code className="text-[11px] font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(108,99,255,0.1)', color: 'var(--color-brand-light)' }}>
                    REQ-{record.id}
                  </code>
                  <span className="text-xs text-text-muted">{userType.subId}</span>
                  <Badge variant={IDENTITY_STATUS_BADGE[record.estado]} size="sm">
                    {IDENTITY_STATUS_LABELS[record.estado]}
                  </Badge>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors p-1 rounded-lg hover:bg-white/5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
          </div>
        </div>

        {/* Body (scrollable) */}
        <div className="px-6 py-4 overflow-y-auto flex-1 space-y-5">
          {/* Identification Info */}
          <div>
            <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Información de Identidad</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-subtle)' }}>
                <p className="text-[10px] text-text-muted uppercase">Tipo ID</p>
                <p className="text-sm font-medium text-text-primary mt-0.5">{getIdTypeLabel(record)}</p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-subtle)' }}>
                <p className="text-[10px] text-text-muted uppercase">Nº Identificación</p>
                <p className="text-sm font-medium text-text-primary font-mono mt-0.5">{getIdNumber(record)}</p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-subtle)' }}>
                <p className="text-[10px] text-text-muted uppercase">Fecha Solicitud</p>
                <p className="text-sm font-medium text-text-primary mt-0.5">{fmtDateTime(record.created_at)}</p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-subtle)' }}>
                <p className="text-[10px] text-text-muted uppercase">Tipo</p>
                <p className="text-sm font-medium text-text-primary mt-0.5">
                  {record.es_registro_inicial ? '🆕 Registro inicial' : '🔄 Actualización'}
                </p>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div>
            <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
              Documentos Adjuntos ({record.documentos.length})
            </h4>
            {record.documentos.length > 0 ? (
              <div className="space-y-2">
                {record.documentos.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 rounded-xl transition-all duration-150 hover:scale-[1.005]"
                    style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-subtle)' }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{
                        background: 'linear-gradient(135deg, rgba(108,99,255,0.12), rgba(56,189,248,0.08))',
                        border: '1px solid rgba(108,99,255,0.2)',
                      }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-light)" strokeWidth="2">
                          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-primary">
                          {ID_TYPE_LABELS[doc.tipo_documento] ?? doc.tipo_documento}
                        </p>
                        <p className="text-[10px] text-text-muted">
                          {doc.nombre_archivo ?? 'Archivo adjunto'} · {doc.mime_type ?? 'documento'}
                        </p>
                      </div>
                    </div>
                    <a
                      href={getDocumentDownloadUrl(record.id, doc.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        // Attach token for authenticated download
                        if (token) {
                          e.preventDefault();
                          fetch(getDocumentDownloadUrl(record.id, doc.id), {
                            headers: { Authorization: `Bearer ${token}` },
                          })
                            .then(res => res.blob())
                            .then(blob => {
                              const url = URL.createObjectURL(blob);
                              window.open(url, '_blank');
                            })
                            .catch(() => alert('Error al abrir el documento'));
                        }
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 hover:scale-105"
                      style={{
                        background: 'rgba(108,99,255,0.1)',
                        color: 'var(--color-brand-light)',
                        border: '1px solid rgba(108,99,255,0.2)',
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                      Revisar
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 rounded-xl" style={{ background: 'var(--color-bg-elevated)', border: '1px dashed var(--color-border)' }}>
                <span className="text-2xl">📄</span>
                <p className="text-xs text-text-muted mt-1">No hay documentos adjuntos</p>
              </div>
            )}
          </div>

          {/* Rejection reason (if exists) */}
          {record.motivo_rechazo && (
            <div className="p-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <p className="text-[10px] text-text-muted uppercase font-semibold mb-1">Motivo de Rechazo</p>
              <p className="text-sm text-text-primary">{record.motivo_rechazo}</p>
            </div>
          )}

          {/* Review info (if reviewed) */}
          {record.fecha_revision && (
            <div className="p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-subtle)' }}>
              <p className="text-[10px] text-text-muted uppercase font-semibold mb-1">Revisión</p>
              <p className="text-sm text-text-primary">
                Revisado el {fmtDateTime(record.fecha_revision)}
                {record.revisado_por ? ` · Admin #${record.revisado_por}` : ''}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 space-y-3" style={{ borderTop: '1px solid var(--color-border-subtle)' }}>
          {/* Informacion Financiera Button */}
          {isProv && (
            <Button
              variant="secondary"
              size="md"
              fullWidth
              onClick={() => {
                onClose();
                router.push(`/dashboard/tickets?searchId=${idValue}&type=proveedor`);
              }}
              leftIcon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>}
            >
              Ver Información Financiera
            </Button>
          )}

          {/* Approve / Reject */}
          {isPending && !isReadOnly ? (
            <div className="flex gap-2">
              <Button
                variant="success"
                size="md"
                fullWidth
                onClick={onApprove}
                loading={actionLoading}
                leftIcon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>}
              >
                Aprobar Solicitud
              </Button>
              <Button
                variant="danger"
                size="md"
                fullWidth
                onClick={onReject}
                loading={actionLoading}
                leftIcon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>}
              >
                Rechazar Solicitud
              </Button>
            </div>
          ) : !isPending ? (
            <div className="flex items-center justify-center gap-2 py-2 rounded-xl" style={{
              background: record.estado === 'APROBADO' ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
              border: `1px solid ${record.estado === 'APROBADO' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
            }}>
              <span className="text-lg">{record.estado === 'APROBADO' ? '✅' : '❌'}</span>
              <p className="text-sm font-semibold" style={{ color: record.estado === 'APROBADO' ? '#10B981' : '#EF4444' }}>
                Solicitud {IDENTITY_STATUS_LABELS[record.estado]}
              </p>
            </div>
          ) : null}

          {/* Reset Password (Security action) */}
          {resetStep === 'idle' ? (
            <button
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-[1.005]"
              style={{
                background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(239,68,68,0.05))',
                border: '1px dashed rgba(245,158,11,0.35)',
                color: '#F59E0B',
              }}
              onClick={() => setResetStep('email_input')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
              Asistir Restablecimiento de Contraseña
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider" style={{ background: 'rgba(245,158,11,0.2)' }}>
                Seguridad
              </span>
            </button>
          ) : resetStep === 'email_input' ? (
            <div className="p-4 rounded-xl space-y-3" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)' }}>
              <p className="text-sm font-semibold text-text-primary">Confirmar correo del usuario</p>
              {resetError && <p className="text-xs text-danger">{resetError}</p>}
              <Input
                placeholder="ejemplo@correo.com"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                type="email"
              />
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" fullWidth onClick={() => setResetStep('idle')} disabled={resetLoading}>Cancelar</Button>
                <Button variant="primary" size="sm" fullWidth onClick={handleSendResetCode} loading={resetLoading}>Enviar Código</Button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl space-y-3" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)' }}>
              <p className="text-sm font-semibold text-text-primary">Ingresar código y nueva contraseña</p>
              {resetError && <p className="text-xs text-danger">{resetError}</p>}
              <Input
                placeholder="Código dictado por usuario"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
              />
              <Input
                placeholder="Nueva Contraseña"
                value={resetNewPassword}
                onChange={(e) => setResetNewPassword(e.target.value)}
              />
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" fullWidth onClick={() => setResetStep('idle')} disabled={resetLoading}>Cancelar</Button>
                <Button variant="primary" size="sm" fullWidth onClick={handleConfirmReset} loading={resetLoading}>Restablecer</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function GestionUsuariosPage() {
  const { isReadOnly } = useAuth();

  // ─── State ─────────────────────────────────────────────────
  const [records, setRecords]             = useState<IdentityUpdateRecord[]>([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [retrying, setRetrying]           = useState(false);

  const [tab, setTab]                     = useState<TabKey>('ALL');
  const [search, setSearch]               = useState('');
  const [filterStatus, setFilterStatus]   = useState<IdentityUpdateStatus | 'ALL'>('ALL');
  const [pendingOnly, setPendingOnly]     = useState(false);

  // Name enrichment
  const [nameMap, setNameMap]             = useState<NameMap>({});
  const fetchedNamesRef                   = useRef(false);

  // Modal
  const [selectedRecord, setSelectedRecord] = useState<IdentityUpdateRecord | null>(null);
  const [confirmAction, setConfirmAction]   = useState<'approve' | 'reject' | null>(null);
  const [actionLoading, setActionLoading]   = useState(false);
  const [motivoRechazo, setMotivoRechazo]   = useState('');
  const [toast, setToast]                   = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // ─── Data Fetching ─────────────────────────────────────────
  const loadData = useCallback(async (showPendingOnly = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = showPendingOnly
        ? await fetchIdentityUpdatesPending()
        : await fetchIdentityUpdatesAll();
      setRecords(data);
      fetchedNamesRef.current = false; // re-fetch names for new data
    } catch (err) {
      console.error('[GestionUsuarios] Fetch error:', err);
      setError(err instanceof Error ? err.message : 'Error desconocido al conectar con el servidor.');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(pendingOnly);
  }, [loadData, pendingOnly]);

  // ─── Name Enrichment (fetch profiles after list loads) ─────
  useEffect(() => {
    if (loading || records.length === 0 || fetchedNamesRef.current) return;
    fetchedNamesRef.current = true;

    const enrichNames = async () => {
      const newMap: NameMap = {};
      const promises: Promise<void>[] = [];

      for (const rec of records) {
        if (isCustomer(rec) && rec.cliente_id !== null) {
          const key = `cli-${rec.cliente_id}`;
          if (nameMap[key]) { newMap[key] = nameMap[key]; continue; }
          promises.push(
            fetchCustomerProfile(rec.cliente_id).then((profile) => {
              const firstName = (profile.primer_nombre as string) ?? (profile.nombre as string) ?? '';
              const lastName = (profile.apellido_paterno as string) ?? (profile.apellido as string) ?? '';
              const full = [firstName, lastName].filter(Boolean).join(' ');
              newMap[key] = full || `Cliente #${rec.cliente_id}`;
            }).catch(() => { newMap[key] = `Cliente #${rec.cliente_id}`; })
          );
        } else if (isProvider(rec) && rec.proveedor_id !== null) {
          const key = `prov-${rec.proveedor_id}`;
          if (nameMap[key]) { newMap[key] = nameMap[key]; continue; }
          promises.push(
            fetchProviderProfile(rec.proveedor_id).then((profile) => {
              const commercialName = (profile.nombre_comercial as string) ?? '';
              const razonSocial = (profile.razon_social as string) ?? '';
              newMap[key] = commercialName || razonSocial || `Comercio #${rec.proveedor_id}`;
            }).catch(() => { newMap[key] = `Comercio #${rec.proveedor_id}`; })
          );
        }
      }

      await Promise.allSettled(promises);
      setNameMap(prev => ({ ...prev, ...newMap }));
    };

    enrichNames();
  }, [loading, records, nameMap]);

  const handleRetry = async () => {
    setRetrying(true);
    await loadData(pendingOnly);
    setRetrying(false);
  };

  // ─── Filtering ─────────────────────────────────────────────
  const filteredRecords = useMemo(() => {
    const q = search.toLowerCase().trim();
    return records.filter((rec) => {
      // Tab filter
      if (tab === 'CUSTOMER' && !isCustomer(rec)) return false;
      if (tab === 'PROVIDER' && !isProvider(rec)) return false;

      // Status filter
      if (filterStatus !== 'ALL' && rec.estado !== filterStatus) return false;

      // Search
      if (q) {
        const code = `req-${rec.id}`;
        const idNum = (rec.pre_numero_identificacion ?? '').toLowerCase();
        const ruc = (rec.pre_ruc ?? '').toLowerCase();
        const name = (nameMap[getNameKey(rec)] ?? '').toLowerCase();
        if (!code.includes(q) && !idNum.includes(q) && !ruc.includes(q) && !name.includes(q)) return false;
      }

      return true;
    });
  }, [records, tab, search, filterStatus, nameMap]);

  // ─── KPI Stats ─────────────────────────────────────────────
  const stats = useMemo(() => ({
    pending:   records.filter(r => r.estado === 'PENDIENTE').length,
    customers: records.filter(r => r.cliente_id !== null).length,
    providers: records.filter(r => r.proveedor_id !== null).length,
    approved:  records.filter(r => r.estado === 'APROBADO').length,
  }), [records]);

  // ─── Actions ───────────────────────────────────────────────
  const handleConfirmAction = async () => {
    if (!selectedRecord || !confirmAction) return;

    // Validation for reject
    if (confirmAction === 'reject' && motivoRechazo.trim().length < 10) {
      setToast({ message: 'El motivo de rechazo debe tener al menos 10 caracteres.', type: 'error' });
      return;
    }

    setActionLoading(true);
    try {
      if (confirmAction === 'approve') {
        await approveIdentityUpdate(selectedRecord.id);
        setRecords(prev => prev.map(r => r.id === selectedRecord.id ? { ...r, estado: 'APROBADO' as IdentityUpdateStatus } : r));
        setToast({ message: `Solicitud REQ-${selectedRecord.id} aprobada exitosamente.`, type: 'success' });
      } else {
        await rejectIdentityUpdate(selectedRecord.id, motivoRechazo.trim());
        setRecords(prev => prev.map(r => r.id === selectedRecord.id ? { ...r, estado: 'RECHAZADO' as IdentityUpdateStatus, motivo_rechazo: motivoRechazo.trim() } : r));
        setToast({ message: `Solicitud REQ-${selectedRecord.id} rechazada.`, type: 'success' });
      }
      setSelectedRecord(prev => prev ? { ...prev, estado: confirmAction === 'approve' ? 'APROBADO' : 'RECHAZADO' } : null);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Error al procesar', type: 'error' });
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
      setMotivoRechazo('');
    }
  };

  // ─── CSS ───────────────────────────────────────────────────
  const selectClass = 'bg-surface-elevated text-text-primary border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all';
  const tabBase = 'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-150';
  const ALL_STATUSES: IdentityUpdateStatus[] = ['PENDIENTE', 'APROBADO', 'RECHAZADO'];
  const TABLE_COLS = ['Usuario', 'ID', 'Código', 'Tipo ID', 'Nº Identificación', 'Docs', 'Estado', 'Fecha', ''];

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Gestión de Usuarios</h2>
          <p className="text-sm text-text-muted mt-0.5">
            Verificación de identidad, activación y rechazo de cuentas de clientes y comercios.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPendingOnly(p => !p)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${pendingOnly ? 'text-white' : 'text-text-muted hover:text-text-primary'}`}
            style={pendingOnly ? {
              background: 'linear-gradient(135deg, rgba(245,158,11,0.3), rgba(239,68,68,0.15))',
              border: '1px solid rgba(245,158,11,0.4)',
            } : { background: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            Solo Pendientes
            {stats.pending > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(245,158,11,0.25)', color: '#F59E0B' }}>
                {stats.pending}
              </span>
            )}
          </button>
          <Button variant="secondary" size="sm" onClick={handleRetry} loading={retrying}
            leftIcon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" /></svg>}>
            Actualizar
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={handleRetry} retrying={retrying} />}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: '⏳ Pendientes', value: stats.pending, color: '#F59E0B', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)' },
          { label: '🧑 Clientes Finales', value: stats.customers, color: 'var(--color-brand-light)', bg: 'rgba(108,99,255,0.08)', border: 'rgba(108,99,255,0.2)' },
          { label: '🏪 Comercios', value: stats.providers, color: '#EF4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)' },
          { label: '✅ Aprobados', value: stats.approved, color: '#10B981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)' },
        ].map((s) => (
          <div key={s.label} className="glass-card p-4 flex flex-col gap-1 transition-all duration-200" style={{ background: s.bg, borderColor: s.border }}>
            <p className="text-xs text-text-muted">{s.label}</p>
            <p className="text-2xl font-bold" style={{ color: s.color }}>
              {loading ? <span className="inline-block w-8 h-7 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.06)' }} /> : s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1 rounded-xl w-fit" style={{ background: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}>
        {([
          { key: 'ALL' as TabKey, label: 'Todos', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>, count: records.length },
          { key: 'CUSTOMER' as TabKey, label: 'Clientes Finales', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>, count: stats.customers },
          { key: 'PROVIDER' as TabKey, label: 'Mi Negocio', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" /></svg>, count: stats.providers },
        ]).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={[tabBase, tab === t.key ? 'text-white' : 'text-text-muted hover:text-text-primary'].join(' ')}
            style={tab === t.key ? { background: 'linear-gradient(135deg, rgba(108,99,255,0.4), rgba(56,189,248,0.2))', border: '1px solid rgba(108,99,255,0.3)' } : {}}
          >
            {t.icon}
            {t.label}
            <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium" style={{
              background: tab === t.key ? 'rgba(255,255,255,0.15)' : 'var(--color-bg-elevated)',
              color: tab === t.key ? 'white' : 'var(--color-text-muted)',
            }}>{t.count}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
        <div className="flex-1 min-w-[200px]">
          <Input placeholder="Buscar por nombre, código, identificación o RUC..." value={search} onChange={(e) => setSearch(e.target.value)}
            leftIcon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>}
          />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as IdentityUpdateStatus | 'ALL')} className={selectClass}>
          <option value="ALL">Todos los estados</option>
          {ALL_STATUSES.map((s) => <option key={s} value={s}>{IDENTITY_STATUS_LABELS[s]}</option>)}
        </select>
        <span className="text-xs text-text-muted">{filteredRecords.length} resultado{filteredRecords.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {TABLE_COLS.map((h, i) => (
                  <th key={i} className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={TABLE_COLS.length} />)
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLS.length} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <span className="text-4xl">{error ? '⚠️' : '📋'}</span>
                      <p className="text-sm font-medium text-text-secondary">
                        {error ? 'No se pudieron cargar los datos' : pendingOnly ? 'No hay solicitudes pendientes' : 'No se encontraron registros'}
                      </p>
                      <p className="text-xs text-text-muted max-w-sm">{error ? 'Verifica tu conexión y permisos.' : 'Ajusta los filtros o cambia de pestaña.'}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => {
                  const userType = getUserTypeLabel(rec);
                  const displayName = nameMap[getNameKey(rec)];
                  const isProv = isProvider(rec);
                  return (
                    <tr key={rec.id} className="table-row-hover cursor-pointer" style={{ borderBottom: '1px solid var(--color-border-subtle)' }}
                      onClick={() => setSelectedRecord(rec)}
                    >
                      {/* Usuario */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0" style={{
                            background: isProv ? 'linear-gradient(135deg, #F59E0B, #EF4444)' : 'linear-gradient(135deg, #6C63FF, #38BDF8)',
                          }}>
                            {displayName ? getInitials(displayName) : userType.icon}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-text-primary">
                              {displayName || userType.label}
                            </p>
                            <p className="text-[10px] text-text-muted">{userType.subId}</p>
                          </div>
                        </div>
                      </td>
                      {/* ID Real */}
                      <td className="px-4 py-3">
                        <span className="font-mono text-sm text-text-secondary">
                          {isProv ? rec.proveedor_id : rec.cliente_id}
                        </span>
                      </td>
                      {/* Código */}
                      <td className="px-4 py-3">
                        <code className="font-mono text-[11px] px-2 py-0.5 rounded font-semibold" style={{ background: 'rgba(108,99,255,0.1)', color: 'var(--color-brand-light)' }}>
                          REQ-{rec.id}
                        </code>
                      </td>
                      {/* Tipo ID */}
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{getIdTypeLabel(rec)}</td>
                      {/* Nº Identificación */}
                      <td className="px-4 py-3 text-sm text-text-secondary font-mono whitespace-nowrap">{getIdNumber(rec)}</td>
                      {/* Docs */}
                      <td className="px-4 py-3">
                        {rec.documentos.length > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(108,99,255,0.1)', color: 'var(--color-brand-light)' }}>
                            📎 {rec.documentos.length}
                          </span>
                        ) : <span className="text-xs text-text-disabled">—</span>}
                      </td>
                      {/* Estado */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={IDENTITY_STATUS_BADGE[rec.estado]} size="sm">{IDENTITY_STATUS_LABELS[rec.estado]}</Badge>
                      </td>
                      {/* Fecha */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-xs text-text-muted">{fmtDate(rec.created_at)}</span>
                          {rec.es_registro_inicial && (
                            <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full w-fit mt-0.5" style={{ background: 'rgba(56,189,248,0.12)', color: '#38BDF8' }}>
                              Registro inicial
                            </span>
                          )}
                        </div>
                      </td>
                      {/* Gestionar */}
                      <td className="px-4 py-3">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); setSelectedRecord(rec); }}
                          leftIcon={<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>}
                        >
                          Gestionar
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Management Modal */}
      <ManagementModal
        record={selectedRecord}
        nameMap={nameMap}
        isOpen={!!selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onApprove={() => setConfirmAction('approve')}
        onReject={() => setConfirmAction('reject')}
        actionLoading={actionLoading}
        isReadOnly={isReadOnly}
      />

      {/* Confirm Approve Modal */}
      <ConfirmModal
        isOpen={confirmAction === 'approve'}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmAction}
        loading={actionLoading}
        variant="warning"
        title="Aprobar Solicitud"
        message={`¿Aprobar la solicitud REQ-${selectedRecord?.id}? La cuenta será activada y el usuario podrá operar en la plataforma.`}
        confirmLabel="Sí, aprobar"
      />

      {/* Reject Modal (with textarea for motivo) */}
      {confirmAction === 'reject' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ animation: 'fadeIn 0.2s ease' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { setConfirmAction(null); setMotivoRechazo(''); }} />
          <div
            className="relative w-full max-w-md rounded-2xl overflow-hidden shadow-2xl"
            style={{
              background: 'var(--color-bg-surface)',
              border: '1px solid rgba(239,68,68,0.3)',
              animation: 'slideUp 0.3s ease',
            }}
          >
            {/* Header */}
            <div className="px-6 pt-6 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
                  background: 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(245,158,11,0.1))',
                  border: '1px solid rgba(239,68,68,0.25)',
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Rechazar Solicitud</h3>
                  <p className="text-xs text-text-muted">REQ-{selectedRecord?.id}</p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 py-4 space-y-3">
              <p className="text-sm text-text-secondary">
                Indica el motivo del rechazo. El usuario recibirá esta razón para que pueda corregir y enviar una nueva solicitud.
              </p>
              <div>
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  Motivo de rechazo <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <textarea
                  value={motivoRechazo}
                  onChange={(e) => setMotivoRechazo(e.target.value)}
                  placeholder="Ej: El documento de cédula está ilegible, por favor suba una imagen más clara..."
                  rows={4}
                  className="w-full rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-disabled resize-none focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all"
                  style={{
                    background: 'var(--color-bg-elevated)',
                    border: motivoRechazo.trim().length > 0 && motivoRechazo.trim().length < 10
                      ? '1px solid rgba(239,68,68,0.5)'
                      : '1px solid var(--color-border)',
                  }}
                  autoFocus
                />
                <div className="flex items-center justify-between mt-1.5">
                  <p className={`text-[10px] ${motivoRechazo.trim().length > 0 && motivoRechazo.trim().length < 10 ? 'text-danger' : 'text-text-disabled'}`}>
                    {motivoRechazo.trim().length > 0 && motivoRechazo.trim().length < 10
                      ? `Faltan ${10 - motivoRechazo.trim().length} caracteres (mínimo 10)`
                      : 'Mínimo 10 caracteres'}
                  </p>
                  <p className="text-[10px] text-text-disabled">{motivoRechazo.trim().length} / 10+</p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 pb-6 flex gap-2">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => { setConfirmAction(null); setMotivoRechazo(''); }}
              >
                Cancelar
              </Button>
              <Button
                variant="danger"
                size="md"
                fullWidth
                onClick={handleConfirmAction}
                loading={actionLoading}
                disabled={motivoRechazo.trim().length < 10}
                leftIcon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>}
              >
                Confirmar Rechazo
              </Button>
            </div>
          </div>
          <style>{`
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
          `}</style>
        </div>
      )}

      {/* Toast */}
      {toast && <ActionToast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
