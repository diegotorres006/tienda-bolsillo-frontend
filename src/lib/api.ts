// ============================================================
// TIENDA BOLSILLO — API Configuration & HTTP Helpers
// ============================================================

/**
 * URL base del backend Python/PostgreSQL.
 * Se lee de la variable de entorno NEXT_PUBLIC_API_URL
 * definida en .env.local
 */
export const API_BASE_URL: string =
  process.env.NEXT_PUBLIC_API_URL ?? 'https://api.tiendabolsillo.com';

// ─── Storage Keys ────────────────────────────────────────────
export const TOKEN_KEY  = 'tb_access_token';
export const USER_KEY   = 'tb_user_profile';

// ─── JWT Helpers ─────────────────────────────────────────────

/**
 * Decodifica un JWT sin verificar la firma (client-side).
 * Retorna el payload como objeto genérico, o `null` si falla.
 */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    // Base64url → Base64 → binary string → JSON
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonStr) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Verifica si un token JWT está expirado.
 * Retorna `true` si está expirado o no se puede leer.
 */
export function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  // Margen de 60 segundos para evitar edge-cases de red
  return Date.now() >= (payload.exp - 60) * 1000;
}

// ─── Fetch con Token ─────────────────────────────────────────

/**
 * Wrapper sobre fetch que inyecta automáticamente el
 * Bearer token desde localStorage (si existe).
 */
export async function apiFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = typeof window !== 'undefined'
    ? localStorage.getItem(TOKEN_KEY)
    : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> ?? {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
}

// ─── Identity Updates — Admin Endpoints ──────────────────────

import type { IdentityUpdateRecord, IdentityUpdateStatus } from './types';

/**
 * Lista todas las solicitudes de identity-update (admin).
 * GET /api/identity-updates/admin/all?estado=...&skip=0&limit=50
 */
export async function fetchIdentityUpdatesAll(
  estado?: IdentityUpdateStatus,
  skip = 0,
  limit = 50,
): Promise<IdentityUpdateRecord[]> {
  const params = new URLSearchParams();
  if (estado) params.set('estado', estado);
  params.set('skip', String(skip));
  params.set('limit', String(limit));

  const res = await apiFetch(`/api/identity-updates/admin/all?${params.toString()}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

/**
 * Lista solo las solicitudes PENDIENTES (admin).
 * GET /api/identity-updates/admin/pending
 */
export async function fetchIdentityUpdatesPending(): Promise<IdentityUpdateRecord[]> {
  const res = await apiFetch('/api/identity-updates/admin/pending');
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

/**
 * Aprueba una solicitud de identity-update.
 * POST /api/identity-updates/admin/{solicitudId}/approve
 */
export async function approveIdentityUpdate(solicitudId: number): Promise<void> {
  const res = await apiFetch(`/api/identity-updates/admin/${solicitudId}/approve`, {
    method: 'POST',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status} al aprobar solicitud`
    );
  }
}

/**
 * Rechaza una solicitud de identity-update.
 * POST /api/identity-updates/admin/{solicitudId}/reject
 * Requiere motivo_rechazo (mínimo 10 caracteres).
 */
export async function rejectIdentityUpdate(solicitudId: number, motivoRechazo: string): Promise<void> {
  const res = await apiFetch(`/api/identity-updates/admin/${solicitudId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ motivo_rechazo: motivoRechazo }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // Handle validation errors array from FastAPI
    if (Array.isArray(body.detail)) {
      const msgs = body.detail.map((e: { msg?: string }) => e.msg ?? '').filter(Boolean);
      throw new Error(msgs.join('. ') || `Error ${res.status} al rechazar solicitud`);
    }
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status} al rechazar solicitud`
    );
  }
}

// ─── Customer / Provider Profiles ────────────────────────────

/**
 * Obtiene perfil público de un cliente por ID.
 * GET /api/customers/{clienteId}
 */
export async function fetchCustomerProfile(clienteId: number): Promise<Record<string, unknown>> {
  const res = await apiFetch(`/api/customers/${clienteId}`);
  if (!res.ok) return {};
  return res.json();
}

/**
 * Obtiene perfil público de un proveedor por ID.
 * GET /api/providers/{proveedorId}
 */
export async function fetchProviderProfile(proveedorId: number): Promise<Record<string, unknown>> {
  const res = await apiFetch(`/api/providers/${proveedorId}`);
  if (!res.ok) return {};
  return res.json();
}

/**
 * Construye la URL para descargar un documento adjunto de una solicitud.
 * GET /api/identity-updates/admin/{solicitudId}/document/{documentoId}
 */
export function getDocumentDownloadUrl(solicitudId: number, documentoId: number): string {
  return `${API_BASE_URL}/api/identity-updates/admin/${solicitudId}/document/${documentoId}`;
}

// ─── Mesa de Ayuda — Bank Account Endpoints ──────────────────

import type { CuentaBancaria, CuentaBancariaUpdatePayload, ResetPasswordPayload } from './types';

/**
 * Lista las cuentas bancarias de un usuario (Cliente Final).
 * GET /api/cuentas/usuario/{usuario_id}
 */
export async function fetchCuentasByUsuario(usuarioId: number): Promise<CuentaBancaria[]> {
  const res = await apiFetch(`/api/cuentas/usuario/${usuarioId}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

/**
 * Lista las cuentas bancarias de un proveedor (Mi Negocio).
 * GET /api/cuentas/proveedor/{proveedor_id}
 */
export async function fetchCuentasByProveedor(proveedorId: number): Promise<CuentaBancaria[]> {
  const res = await apiFetch(`/api/cuentas/proveedor/${proveedorId}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

/**
 * Modifica los datos de una cuenta bancaria.
 * PATCH /api/cuentas/{cuenta_id}
 */
export async function updateCuentaBancaria(
  cuentaId: number,
  data: CuentaBancariaUpdatePayload,
): Promise<CuentaBancaria> {
  const res = await apiFetch(`/api/cuentas/${cuentaId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (Array.isArray(body.detail)) {
      const msgs = body.detail.map((e: { msg?: string }) => e.msg ?? '').filter(Boolean);
      throw new Error(msgs.join('. ') || `Error ${res.status} al modificar cuenta`);
    }
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status} al modificar cuenta`
    );
  }
  return res.json();
}

/**
 * Desactiva (elimina lógicamente) una cuenta bancaria.
 * DELETE /api/cuentas/{cuenta_id}
 */
export async function deleteCuentaBancaria(cuentaId: number): Promise<void> {
  const res = await apiFetch(`/api/cuentas/${cuentaId}`, { method: 'DELETE' });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status} al desactivar cuenta`
    );
  }
}

/**
 * Inicia un reset de contraseña para un usuario.
 * POST /api/auth/reset-password
 */
export async function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  const res = await apiFetch('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (Array.isArray(body.detail)) {
      const msgs = body.detail.map((e: { msg?: string }) => e.msg ?? '').filter(Boolean);
      throw new Error(msgs.join('. ') || `Error ${res.status} al restablecer contraseña`);
    }
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status} al restablecer contraseña`
    );
  }
}

/**
 * Solicita código de verificación al correo para restablecimiento.
 * POST /api/auth/forgot-password
 */
export async function forgotPassword(email: string): Promise<void> {
  const params = new URLSearchParams();
  params.append('email', email);
  const res = await apiFetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status} al solicitar código`
    );
  }
}

// ─── KPIs — Activity Data Endpoints ──────────────────────────

/**
 * Extrae el histórico total de solicitudes de artículos del ecosistema móvil.
 * GET /api/requests
 */
export async function fetchRequests(): Promise<Record<string, unknown>[]> {
  const res = await apiFetch('/api/requests');
  if (!res.ok) {
    if (res.status === 404) return []; // Si no hay registros, retornar vacío en lugar de romper
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

/**
 * Totaliza el acumulado de clientes registrados.
 * GET /api/customers/
 */
export async function fetchAllCustomers(): Promise<Record<string, unknown>[]> {
  const res = await apiFetch('/api/customers/');
  if (!res.ok) {
    if (res.status === 404) return [];
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

/**
 * Totaliza la cantidad de proveedores activos.
 * GET /api/providers/
 */
export async function fetchAllProviders(): Promise<Record<string, unknown>[]> {
  const res = await apiFetch('/api/providers/');
  if (!res.ok) {
    if (res.status === 404) return [];
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

// ─── CRM — Geographic & FCM Endpoints ────────────────────────

/**
 * Extrae el listado de provincias habilitadas.
 * GET /api/ubicaciones/provincias
 */
export async function fetchProvincias(): Promise<Record<string, unknown>[]> {
  const res = await apiFetch('/api/ubicaciones/provincias');
  if (!res.ok) {
    if (res.status === 404) return [];
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

/**
 * Envía una notificación Push tipo "Ping-Pong" para validar la conexión FCM.
 * POST /api/fcm/test/{user_id}
 */
export async function sendFcmTest(userId: number): Promise<Record<string, unknown>> {
  const res = await apiFetch(`/api/fcm/test/${userId}`, { method: 'POST' });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status} al enviar notificación`
    );
  }
  return res.json();
}

// ─── Monitoreo — Health Check Endpoints ──────────────────────

/**
 * Sonda de persistencia: verifica que la DB PostgreSQL está conectada.
 * GET /api/bancos/
 */
export async function fetchBancos(): Promise<Record<string, unknown>[]> {
  const res = await apiFetch('/api/bancos/');
  if (!res.ok) {
    throw new Error(`Error ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

/**
 * Ping al servidor para medir latencia.
 * Temporalmente apunta a /api/bancos/ hasta que el backend implemente /api/health
 */
export async function pingServer(): Promise<{ ok: boolean; latencyMs: number }> {
  const start = performance.now();
  try {
    const res = await apiFetch('/api/bancos/');
    const latencyMs = Math.round(performance.now() - start);
    return { ok: res.ok, latencyMs };
  } catch {
    const latencyMs = Math.round(performance.now() - start);
    return { ok: false, latencyMs };
  }
}

// ─── Nuevas Métricas de Negocio ──────────────────────────────
import type { MetricasNegocio, PaginatedMetricasNegocioResponse } from './types';

/**
 * Obtiene el ranking de métricas de negocios.
 * GET /api/metrics/negocios
 */
export async function fetchMetricasNegocios(
  page: number = 1,
  limit: number = 20,
  fechaDesde?: string,
  fechaHasta?: string
): Promise<PaginatedMetricasNegocioResponse> {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));
  if (fechaDesde) params.set('fecha_desde', fechaDesde);
  if (fechaHasta) params.set('fecha_hasta', fechaHasta);

  const res = await apiFetch(`/api/metrics/negocios?${params.toString()}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

/**
 * Obtiene las métricas de un negocio puntual.
 * GET /api/metrics/negocios/{proveedor_id}
 */
export async function fetchMetricasNegocioById(
  proveedorId: number,
  fechaDesde?: string,
  fechaHasta?: string
): Promise<MetricasNegocio> {
  const params = new URLSearchParams();
  if (fechaDesde) params.set('fecha_desde', fechaDesde);
  if (fechaHasta) params.set('fecha_hasta', fechaHasta);

  const qs = params.toString();
  const url = `/api/metrics/negocios/${proveedorId}${qs ? '?' + qs : ''}`;
  const res = await apiFetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      typeof body.detail === 'string' ? body.detail : `Error ${res.status}: ${res.statusText}`
    );
  }
  return res.json();
}

// ─── Administración de Usuarios Internos ────────────────────────

export async function fetchInternalUsers(rol?: string): Promise<any> {
  const url = rol && rol !== 'ALL' ? `/api/admin/usuarios-internos?rol=${rol}` : '/api/admin/usuarios-internos';
  const res = await apiFetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(typeof body.detail === 'string' ? body.detail : `Error ${res.status}`);
  }
  return res.json();
}

export async function createInternalUser(payload: any): Promise<any> {
  const res = await apiFetch('/api/admin/usuarios-internos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (Array.isArray(body.detail)) {
      throw new Error(body.detail.map((e: any) => e.msg).join('. '));
    }
    throw new Error(typeof body.detail === 'string' ? body.detail : `Error ${res.status}`);
  }
  return res.json();
}

export async function updateInternalUserRoles(userId: string | number, roles: string[]): Promise<any> {
  const res = await apiFetch(`/api/admin/usuarios-internos/${userId}/roles`, {
    method: 'PATCH',
    body: JSON.stringify({ roles }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (Array.isArray(body.detail)) {
      throw new Error(body.detail.map((e: any) => e.msg).join('. '));
    }
    throw new Error(typeof body.detail === 'string' ? body.detail : `Error ${res.status}`);
  }
  return res.json();
}

export async function disableInternalUser(userId: string | number): Promise<any> {
  const res = await apiFetch(`/api/admin/usuarios-internos/${userId}/deshabilitar`, {
    method: 'POST',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(typeof body.detail === 'string' ? body.detail : `Error ${res.status}`);
  }
  return res.json();
}

export async function enableInternalUser(userId: string | number): Promise<any> {
  const res = await apiFetch(`/api/admin/usuarios-internos/${userId}/habilitar`, {
    method: 'POST',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(typeof body.detail === 'string' ? body.detail : `Error ${res.status}`);
  }
  return res.json();
}

