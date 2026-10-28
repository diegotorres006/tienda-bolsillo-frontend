'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/widgets/Button';
import { Badge } from '@/widgets/Badge';
import { Input } from '@/widgets/Input';
import { Modal, ConfirmModal } from '@/widgets/Modal';
import { CUENTA_ESTADO_LABELS, CUENTA_ESTADO_BADGE } from '@/lib/constants';
import {
  fetchCuentasByUsuario, fetchCuentasByProveedor,
  updateCuentaBancaria, deleteCuentaBancaria,
} from '@/lib/api';
import type {
  CuentaBancaria, CuentaBancariaUpdatePayload, CuentaSearchMode,
} from '@/lib/types';

// ─── Bank Card Tile (dark credit-card style) ──────────────────
function BankCardTile({
  cuenta,
  onEdit,
  onDeactivate,
  canAct,
}: {
  cuenta: CuentaBancaria;
  onEdit: () => void;
  onDeactivate: () => void;
  canAct: boolean;
}) {
  const isActive = cuenta.estado === 'ACTIVO';
  return (
    <div
      className="relative rounded-2xl p-5 flex flex-col gap-4 transition-all duration-200 hover:-translate-y-1 group overflow-hidden"
      style={{
        background: 'linear-gradient(145deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        border: '1px solid rgba(108,99,255,0.2)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
        minHeight: 200,
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 32px rgba(108,99,255,0.25)';
        (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(108,99,255,0.4)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 24px rgba(0,0,0,0.3)';
        (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(108,99,255,0.2)';
      }}
    >
      {/* Decorative circles */}
      <div
        className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-10"
        style={{ background: 'linear-gradient(135deg, #6C63FF, #38BDF8)' }}
      />
      <div
        className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full opacity-10"
        style={{ background: 'linear-gradient(135deg, #38BDF8, #6C63FF)' }}
      />

      {/* Row: Bank name + status */}
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold text-white"
            style={{ background: 'linear-gradient(135deg, rgba(108,99,255,0.5), rgba(56,189,248,0.3))' }}
          >
            🏦
          </div>
          <span className="text-sm font-semibold text-white/90">{cuenta.banco.nombre_banco}</span>
        </div>
        <Badge
          variant={CUENTA_ESTADO_BADGE[cuenta.estado] ?? 'danger'}
          size="sm"
          dot={false}
        >
          {CUENTA_ESTADO_LABELS[cuenta.estado] ?? cuenta.estado}
        </Badge>
      </div>

      {/* Account number (monospaced) */}
      <div className="relative z-10">
        <p className="text-[10px] text-white/40 uppercase tracking-wider mb-1">Número de cuenta</p>
        <p className="text-lg font-mono font-semibold text-white/95 tracking-widest">
          {cuenta.numero_cuenta}
        </p>
        <p className="text-[10px] text-white/50 mt-0.5">{cuenta.tipo_cuenta}</p>
      </div>

      {/* Holder info */}
      <div className="flex items-end justify-between relative z-10 mt-auto">
        <div>
          <p className="text-[10px] text-white/40 uppercase tracking-wider mb-0.5">Titular</p>
          <p className="text-xs font-medium text-white/85">{cuenta.nombre_titular}</p>
          <p className="text-[10px] text-white/50 font-mono">{cuenta.ci_ruc}</p>
        </div>
        {canAct && (
          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-all"
              title="Editar cuenta"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
            {isActive && (
              <button
                onClick={(e) => { e.stopPropagation(); onDeactivate(); }}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-red-400/70 hover:text-red-400 hover:bg-red-500/10 transition-all"
                title="Desactivar cuenta"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Edit Cuenta Modal ────────────────────────────────────────
function EditCuentaModal({
  cuenta,
  onClose,
  onSave,
  loading,
}: {
  cuenta: CuentaBancaria;
  onClose: () => void;
  onSave: (data: CuentaBancariaUpdatePayload) => void;
  loading: boolean;
}) {
  const [form, setForm] = useState<CuentaBancariaUpdatePayload>({
    numero_cuenta: cuenta.numero_cuenta,
    tipo_cuenta: cuenta.tipo_cuenta,
    nombre_titular: cuenta.nombre_titular,
    ci_ruc: cuenta.ci_ruc,
    email: cuenta.email,
  });

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Editar Cuenta Bancaria"
      subtitle={`${cuenta.banco.nombre_banco} · Cuenta #${cuenta.id}`}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button
            variant="primary"
            onClick={() => onSave(form)}
            loading={loading}
            disabled={!form.numero_cuenta?.trim() || !form.nombre_titular?.trim()}
          >
            Guardar Cambios
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Número de cuenta"
          value={form.numero_cuenta ?? ''}
          onChange={(e) => setForm({ ...form, numero_cuenta: e.target.value })}
          placeholder="0123456789"
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text-secondary">Tipo de cuenta</label>
          <select
            value={form.tipo_cuenta ?? ''}
            onChange={(e) => setForm({ ...form, tipo_cuenta: e.target.value })}
            className="w-full bg-surface-elevated text-text-primary border border-border rounded-md px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all"
          >
            <option value="AHORRO">Ahorro</option>
            <option value="CORRIENTE">Corriente</option>
          </select>
        </div>
        <Input
          label="Nombre del titular"
          value={form.nombre_titular ?? ''}
          onChange={(e) => setForm({ ...form, nombre_titular: e.target.value })}
          placeholder="Nombre completo"
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="CI / RUC"
            value={form.ci_ruc ?? ''}
            onChange={(e) => setForm({ ...form, ci_ruc: e.target.value })}
            placeholder="0912345678"
          />
          <Input
            label="Email"
            type="email"
            value={form.email ?? ''}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="titular@email.com"
          />
        </div>
      </div>
    </Modal>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function TicketsPage() {
  const { isReadOnly } = useAuth();
  const searchParams = useSearchParams();

  // ── Banking state ──
  const [bankSearchId, setBankSearchId]         = useState('');
  const [bankCuentas, setBankCuentas]           = useState<CuentaBancaria[]>([]);
  const [bankLoading, setBankLoading]           = useState(false);
  const [bankSearched, setBankSearched]         = useState(false);
  const [bankError, setBankError]               = useState<string | null>(null);
  const [bankSuccessMsg, setBankSuccessMsg]     = useState<string | null>(null);
  const [editingCuenta, setEditingCuenta]       = useState<CuentaBancaria | null>(null);
  const [editLoading, setEditLoading]           = useState(false);
  const [deactivatingCuenta, setDeactivatingCuenta] = useState<CuentaBancaria | null>(null);
  const [deactivateLoading, setDeactivateLoading]   = useState(false);

  // ── Alert helpers ──
  const clearBankAlert = useCallback(() => {
    setBankError(null);
    setBankSuccessMsg(null);
  }, []);

  // ── Search handler ──
  const executeSearch = useCallback(async (idStr: string) => {
    const id = parseInt(idStr, 10);
    if (isNaN(id) || id <= 0) {
      setBankError('Ingresa un ID numérico válido.');
      return;
    }
    clearBankAlert();
    setBankLoading(true);
    setBankSearched(false);
    try {
      const cuentas = await fetchCuentasByProveedor(id);
      setBankCuentas(cuentas);
      setBankSearched(true);
    } catch (err: unknown) {
      setBankError(err instanceof Error ? err.message : 'Error al buscar cuentas.');
    } finally {
      setBankLoading(false);
    }
  }, [clearBankAlert]);

  // ── Auto-search from URL params (?searchId=X) ──
  const urlId = searchParams.get('searchId');

  useEffect(() => {
    if (urlId && urlId.trim()) {
      setBankSearchId(urlId.trim());
      executeSearch(urlId.trim());
    }
  }, [urlId, executeSearch]);

  // ── Manual search trigger ──
  const handleBankSearch = useCallback((e?: React.FormEvent) => {
    if (e) e.preventDefault();
    executeSearch(bankSearchId);
  }, [bankSearchId, executeSearch]);

  // ── Edit handler ──
  const handleEditCuenta = useCallback(async (data: CuentaBancariaUpdatePayload) => {
    if (!editingCuenta) return;
    setEditLoading(true);
    clearBankAlert();
    try {
      const updated = await updateCuentaBancaria(editingCuenta.id, data);
      setBankCuentas((prev) => prev.map((c) => c.id === updated.id ? updated : c));
      setEditingCuenta(null);
      setBankSuccessMsg('Cuenta actualizada correctamente.');
    } catch (err: unknown) {
      setBankError(err instanceof Error ? err.message : 'Error al actualizar cuenta.');
    } finally {
      setEditLoading(false);
    }
  }, [editingCuenta, clearBankAlert]);

  // ── Deactivate handler ──
  const handleDeactivateCuenta = useCallback(async () => {
    if (!deactivatingCuenta) return;
    setDeactivateLoading(true);
    clearBankAlert();
    try {
      await deleteCuentaBancaria(deactivatingCuenta.id);
      setBankCuentas((prev) => prev.filter((c) => c.id !== deactivatingCuenta.id));
      setDeactivatingCuenta(null);
      setBankSuccessMsg('Cuenta desactivada correctamente.');
    } catch (err: unknown) {
      setBankError(err instanceof Error ? err.message : 'Error al desactivar cuenta.');
    } finally {
      setDeactivateLoading(false);
    }
  }, [deactivatingCuenta, clearBankAlert]);

  const selectClass = 'bg-surface-elevated text-text-primary border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all';

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Soporte Bancario y Accesos</h2>
          <p className="text-sm text-text-muted mt-0.5">
            Consulta, edición y gestión de cuentas bancarias vinculadas a tus proveedores (Mi Negocio).
          </p>
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* ─── Left Panel: Search ─── */}
        <div className="lg:col-span-2 space-y-5">
          {/* Alert messages */}
          {bankError && (
            <div
              className="flex items-center gap-3 p-3 rounded-xl text-sm animate-[fadeIn_200ms_ease]"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: 'var(--color-danger)' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
              <span className="flex-1">{bankError}</span>
              <button onClick={clearBankAlert} className="text-danger hover:text-white transition-colors">✕</button>
            </div>
          )}
          {bankSuccessMsg && (
            <div
              className="flex items-center gap-3 p-3 rounded-xl text-sm animate-[fadeIn_200ms_ease]"
              style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)', color: 'var(--color-success)' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              <span className="flex-1">{bankSuccessMsg}</span>
              <button onClick={clearBankAlert} className="text-success hover:text-white transition-colors">✕</button>
            </div>
          )}

          {/* Search Card */}
          <form className="glass-card p-5 space-y-4" onSubmit={handleBankSearch}>
            <div>
              <p className="text-xs text-text-muted font-medium uppercase tracking-wider mb-3">Buscar Mi Negocio</p>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    placeholder="ID del proveedor"
                    type="number"
                    value={bankSearchId}
                    onChange={(e) => setBankSearchId(e.target.value)}
                    leftIcon={
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                      </svg>
                    }
                  />
                </div>
              </div>
            </div>
            <Button
              type="submit"
              id="btn-buscar-cuentas"
              variant="primary"
              loading={bankLoading}
              disabled={!bankSearchId.trim()}
              leftIcon={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              }
            >
              Buscar Cuentas
            </Button>

            {/* Info hint */}
            <div
              className="flex items-center gap-2 p-3 rounded-lg text-xs text-text-muted"
              style={{ background: 'var(--color-bg-base)', border: '1px solid var(--color-border-subtle)' }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <span>
                Ingresa el ID del proveedor para gestionar la configuración bancaria de su negocio.
              </span>
            </div>
          </form>

          {/* Search summary — only when results exist */}
          {bankSearched && bankCuentas.length > 0 && (
            <div className="glass-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
                  style={{ background: 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(56,189,248,0.08))' }}
                >
                  💳
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">{bankCuentas.length} cuenta{bankCuentas.length !== 1 ? 's' : ''} encontrada{bankCuentas.length !== 1 ? 's' : ''}</p>
                  <p className="text-[10px] text-text-muted">
                    Proveedor ID: {bankSearchId}
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                {bankCuentas.filter((c) => c.estado === 'ACTIVO').length > 0 && (
                  <Badge variant="success" size="sm" dot={false}>
                    {bankCuentas.filter((c) => c.estado === 'ACTIVO').length} activa{bankCuentas.filter((c) => c.estado === 'ACTIVO').length !== 1 ? 's' : ''}
                  </Badge>
                )}
                {bankCuentas.filter((c) => c.estado !== 'ACTIVO').length > 0 && (
                  <Badge variant="danger" size="sm" dot={false}>
                    {bankCuentas.filter((c) => c.estado !== 'ACTIVO').length} inactiva{bankCuentas.filter((c) => c.estado !== 'ACTIVO').length !== 1 ? 's' : ''}
                  </Badge>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ─── Right Panel: Bank Cards ─── */}
        <div className="lg:col-span-3">
          {!bankSearched && !bankLoading ? (
            /* Initial empty state */
            <div className="glass-card p-12 text-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-4"
                style={{ background: 'linear-gradient(135deg, rgba(108,99,255,0.12), rgba(56,189,248,0.06))' }}
              >
                🏦
              </div>
              <p className="text-text-secondary font-medium text-sm mb-1">Consulta de Cuentas Bancarias</p>
              <p className="text-text-muted text-xs">
                Ingresa un ID de usuario o proveedor y haz clic en <span className="text-brand-light font-medium">Buscar Cuentas</span> para consultar las tarjetas bancarias vinculadas.
              </p>
            </div>
          ) : bankLoading ? (
            /* Loading state */
            <div className="glass-card p-12 text-center">
              <div className="w-8 h-8 rounded-full border-2 border-brand border-t-transparent animate-spin mx-auto mb-4" />
              <p className="text-text-muted text-sm">Consultando cuentas bancarias…</p>
            </div>
          ) : bankCuentas.length === 0 ? (
            /* No results state */
            <div className="glass-card p-12 text-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-4"
                style={{ background: 'rgba(245,158,11,0.1)' }}
              >
                📭
              </div>
              <p className="text-text-secondary font-medium text-sm mb-1">Sin cuentas bancarias</p>
              <p className="text-text-muted text-xs">El usuario no registra cuentas bancarias vinculadas.</p>
            </div>
          ) : (
            /* Card Grid */
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {bankCuentas.map((cuenta) => (
                <BankCardTile
                  key={cuenta.id}
                  cuenta={cuenta}
                  canAct={!isReadOnly}
                  onEdit={() => setEditingCuenta(cuenta)}
                  onDeactivate={() => setDeactivatingCuenta(cuenta)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      {editingCuenta && (
        <EditCuentaModal
          cuenta={editingCuenta}
          onClose={() => setEditingCuenta(null)}
          onSave={handleEditCuenta}
          loading={editLoading}
        />
      )}
      <ConfirmModal
        isOpen={!!deactivatingCuenta}
        onClose={() => setDeactivatingCuenta(null)}
        onConfirm={handleDeactivateCuenta}
        title="Desactivar Cuenta Bancaria"
        message={`¿Estás seguro de desactivar la cuenta ${deactivatingCuenta?.numero_cuenta ?? ''} del banco ${deactivatingCuenta?.banco?.nombre_banco ?? ''}? Esta acción no se puede revertir fácilmente.`}
        confirmLabel="Desactivar"
        variant="danger"
        loading={deactivateLoading}
      />
    </div>
  );
}
