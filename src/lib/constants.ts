import type { UserRole, AccountStatus, DocumentStatus, SubscriptionPlan, ClientType, TicketStatus, TicketPriority, TicketType, KpiFrequency, CampaignStatus, CampaignChannel, SessionType, ServiceStatus, IdentityUpdateStatus } from './types';

// ─── Role Labels ─────────────────────────────────────────────
export const ROLE_LABELS: Record<UserRole, string> = {
  PLATFORM_ADMIN: 'Administrador de Plataforma',
  SECURITY_ADMIN: 'Administrador de Seguridad',
  SUPPORT_STAFF: 'Soporte / Staff de Ventas',
  AUDITOR: 'Auditor de Seguridad',
  ANALYST: 'Consultor / Analista',
};

// ─── Account Status Labels ────────────────────────────────────
export const STATUS_LABELS: Record<AccountStatus, string> = {
  active: 'Activo',
  suspended: 'Suspendido',
  inactive: 'Inactivo',
  pending: 'Pendiente',
};

// ─── Document Status Labels ───────────────────────────────────
export const DOC_STATUS_LABELS: Record<DocumentStatus, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
};

// ─── Plan Labels ──────────────────────────────────────────────
export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  FREEMIUM: 'Freemium',
  PREMIUM: 'Premium',
};

// ─── Client Type Labels ───────────────────────────────────────
export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  CLIENTE_FINAL: 'Cliente Final',
  MI_NEGOCIO: 'Mi Negocio',
};

// ─── Role → Badge variant mapping ────────────────────────────
export const ROLE_BADGE_VARIANT: Record<UserRole, 'brand' | 'danger' | 'warning' | 'info' | 'neutral'> = {
  PLATFORM_ADMIN: 'brand',
  SECURITY_ADMIN: 'danger',
  SUPPORT_STAFF: 'info',
  AUDITOR: 'warning',
  ANALYST: 'neutral',
};

// ─── Status → Badge variant mapping ──────────────────────────
export const STATUS_BADGE_VARIANT: Record<AccountStatus, 'success' | 'danger' | 'warning' | 'neutral'> = {
  active: 'success',
  suspended: 'warning',
  inactive: 'danger',
  pending: 'neutral',
};

// ─── Doc Status → Badge variant mapping ──────────────────────
export const DOC_STATUS_BADGE_VARIANT: Record<DocumentStatus, 'success' | 'danger' | 'warning'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

// ─── Ticket Status Labels ────────────────────────────────────
export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Abierto',
  in_progress: 'En Proceso',
  resolved: 'Resuelto',
  closed: 'Cerrado',
};

export const TICKET_STATUS_BADGE: Record<TicketStatus, 'danger' | 'warning' | 'success' | 'neutral'> = {
  open: 'danger',
  in_progress: 'warning',
  resolved: 'success',
  closed: 'neutral',
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  high: 'Alta',
  medium: 'Media',
  low: 'Baja',
};

export const TICKET_PRIORITY_BADGE: Record<TicketPriority, 'danger' | 'warning' | 'neutral'> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};

export const TICKET_TYPE_LABELS: Record<TicketType, string> = {
  incident: 'Incidente',
  claim: 'Reclamo',
  data_update: 'Actualizar Datos',
  profile_change: 'Cambio de Perfil',
  billing: 'Facturación',
  support: 'Soporte General',
};

// ─── KPI Frequency Labels ──────────────────────────────────
export const KPI_FREQUENCY_LABELS: Record<KpiFrequency, string> = {
  daily: 'Diario',
  weekly: 'Semanal',
  monthly: 'Mensual',
};

// ─── RBAC — which roles can see which sidebar items ──────────
export const SIDEBAR_ACCESS: Record<string, UserRole[]> = {
  'usuarios-internos': ['PLATFORM_ADMIN', 'SECURITY_ADMIN'],
  'clientes': ['PLATFORM_ADMIN', 'SUPPORT_STAFF'],
  'dashboard': ['PLATFORM_ADMIN', 'ANALYST', 'AUDITOR', 'SUPPORT_STAFF', 'SECURITY_ADMIN'],
  'kpis': ['PLATFORM_ADMIN', 'ANALYST', 'AUDITOR', 'SUPPORT_STAFF'],
  'crm': ['PLATFORM_ADMIN', 'SUPPORT_STAFF'],
  'tickets': ['PLATFORM_ADMIN', 'SUPPORT_STAFF'],
  'monitoreo': ['PLATFORM_ADMIN'],
  'seguridad': ['PLATFORM_ADMIN', 'SECURITY_ADMIN', 'AUDITOR'],
  'pagos': ['PLATFORM_ADMIN'],
};

// ─── Read-only roles ──────────────────────────────────────────
export const READ_ONLY_ROLES: UserRole[] = ['AUDITOR', 'ANALYST'];

// ─── CRM Labels ───────────────────────────────────────────────
export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: 'Borrador',
  scheduled: 'Programada',
  active: 'Activa',
  paused: 'Pausada',
  completed: 'Completada',
};

export const CAMPAIGN_STATUS_BADGE: Record<CampaignStatus, 'neutral' | 'info' | 'brand' | 'warning' | 'success'> = {
  draft: 'neutral',
  scheduled: 'info',
  active: 'brand',
  paused: 'warning',
  completed: 'success',
};

export const CAMPAIGN_CHANNEL_LABELS: Record<CampaignChannel, string> = {
  email: 'Email',
  sms: 'SMS',
  push: 'Notificación Push',
  whatsapp: 'WhatsApp',
};

export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  venta: 'Sesión de Venta',
  capacitacion: 'Capacitación',
  soporte: 'Soporte Técnico',
};

export const SESSION_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  completed: 'Realizada',
  cancelled: 'Cancelada',
};

// ─── Monitoreo & Seguridad Labels ────────────────────────────
export const SERVICE_STATUS_LABELS: Record<ServiceStatus, string> = {
  operational: 'Operacional',
  degraded: 'Degradado',
  outage: 'Caída',
  maintenance: 'Mantenimiento',
};

export const SERVICE_STATUS_BADGE: Record<ServiceStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  operational: 'success',
  degraded: 'warning',
  outage: 'danger',
  maintenance: 'neutral',
};

export const AUDIT_SEVERITY_BADGE: Record<string, 'neutral' | 'info' | 'warning' | 'danger'> = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  critical: 'danger',
};

export const LOG_LEVEL_BADGE: Record<string, 'neutral' | 'info' | 'warning' | 'danger'> = {
  info: 'neutral',
  warning: 'warning',
  error: 'danger',
  critical: 'danger',
};

// ─── Identity Update Status (Real Backend) ───────────────────
export const IDENTITY_STATUS_LABELS: Record<IdentityUpdateStatus, string> = {
  PENDIENTE: 'Pendiente',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
};

export const IDENTITY_STATUS_BADGE: Record<IdentityUpdateStatus, 'warning' | 'success' | 'danger'> = {
  PENDIENTE: 'warning',
  APROBADO: 'success',
  RECHAZADO: 'danger',
};

// ─── Identification Type Labels ──────────────────────────────
export const ID_TYPE_LABELS: Record<string, string> = {
  CEDULA: 'Cédula',
  RUC: 'RUC',
  PASAPORTE: 'Pasaporte',
  COPIA_CEDULA: 'Copia Cédula',
  RUC_DOC: 'Documento RUC',
  OTRO: 'Otro',
};

// ─── Bank Account Status (Mesa de Ayuda) ─────────────────────
export const CUENTA_ESTADO_LABELS: Record<string, string> = {
  ACTIVO: 'Activo',
  INACTIVO: 'Inactivo',
};

export const CUENTA_ESTADO_BADGE: Record<string, 'success' | 'danger'> = {
  ACTIVO: 'success',
  INACTIVO: 'danger',
};
