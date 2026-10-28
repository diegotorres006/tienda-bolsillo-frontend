// ============================================================
// TIENDA BOLSILLO — Global TypeScript Types
// ============================================================

// ─── Roles ───────────────────────────────────────────────────
export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'SECURITY_ADMIN'
  | 'SUPPORT_STAFF'
  | 'AUDITOR'
  | 'ANALYST';

// ─── Account statuses ────────────────────────────────────────
export type AccountStatus = 'active' | 'suspended' | 'inactive' | 'pending';

// ─── Internal Users (employees / collaborators / third parties) ──
export interface InternalUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  department: string;
  phone?: string;
  createdAt: string;   // ISO date string
  lastLogin?: string;  // ISO date string
  avatarInitials: string;
}

// ─── Client Types ────────────────────────────────────────────
export type ClientType = 'CLIENTE_FINAL' | 'MI_NEGOCIO';
export type SubscriptionPlan = 'FREEMIUM' | 'PREMIUM';
export type DocumentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type BillingStatus  = 'paid' | 'pending' | 'failed' | 'refunded';
export type PaymentGateway = 'PayCo' | 'Stripe' | 'Efectivo';

// ─── Billing Record (from payment gateway) ───────────────────
export interface BillingRecord {
  id: string;
  clientId: string;
  concept: string;
  amount: number;
  currency: 'USD';
  plan: SubscriptionPlan;
  status: BillingStatus;
  id_transaccion_bancaria: string; // e.g. TXN-PAYCO-20260401-0012
  gateway: PaymentGateway;
  billedAt: string; // ISO date string
}

export interface EnablerDocument {
  id: string;
  name: string;
  type: string;
  status: DocumentStatus;
  uploadedAt: string;
  url?: string;
  rejectionReason?: string;
}

export interface ClientUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  clientType: ClientType;
  status: AccountStatus;
  plan: SubscriptionPlan;
  businessName?: string;        // Only for MI_NEGOCIO
  ruc?: string;                 // Only for MI_NEGOCIO
  documentStatus: DocumentStatus;
  documents: EnablerDocument[];
  registeredAt: string;
  lastActivity?: string;
  city: string;
  country: string;
  avatarInitials: string;
  billingHistory?: BillingRecord[];  // Payment gateway history
  marqueeText?: string;              // Advertising marquee text (Premium only)
  planRenewalAt?: string;            // Next renewal date ISO string
}

// ─── Auth ────────────────────────────────────────────────────
export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  department: string;
}

// ─── Tickets / Help Desk ─────────────────────────────────────
export type TicketStatus   = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'high' | 'medium' | 'low';
export type TicketType     = 'incident' | 'claim' | 'data_update' | 'profile_change' | 'billing' | 'support';

export interface TicketNote {
  id: string;
  author: string;
  authorRole: string;
  content: string;
  createdAt: string;
  isInternal: boolean; // true = staff-only note
}

// ─── Courier (external shipping provider) ────────────────────
export type CourierStatus = 'en_ruta' | 'entregado' | 'devuelto' | 'en_bodega' | 'procesando';

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  type: TicketType;
  clientType: ClientType;
  clientId: string;
  clientName: string;
  clientEmail: string;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  notes: TicketNote[];
  // ─── External Courier Data ──────────────────────────────────
  empresa_courier?: string;    // e.g. 'Servientrega', 'DHL'
  codigo_guia?: string;        // e.g. 'SECO-20260601-0042'
  estado_envio?: CourierStatus;
}

// ─── KPIs ────────────────────────────────────────────────────
export type KpiTrend      = 'up' | 'down' | 'stable';
export type KpiFrequency  = 'daily' | 'weekly' | 'monthly';

export interface KpiDataPoint {
  label: string; // e.g. 'Ene', 'Semana 1', 'Lun'
  value: number;
}

export interface Kpi {
  id: string;
  accountId: string;     // Mi Negocio account ID
  accountName: string;
  name: string;
  description?: string;
  currentValue: number;
  targetValue: number;
  unit: string;          // '$', '%', 'unidades', 'clientes', etc.
  frequency: KpiFrequency;
  trend: KpiTrend;
  trendPercent: number;
  historicalData: KpiDataPoint[];
  createdAt: string;
  updatedAt: string;
}

export interface PlatformMetric {
  id: string;
  label: string;
  value: number;
  previousValue: number;
  unit: string;
  prefix?: string;       // '$', etc.
  trend: KpiTrend;
  trendPercent: number;
  historicalData: KpiDataPoint[];
  color: string;
}

// ─── KPI Tiempo de Ciclo (Vistas Materializadas) ─────────────
export interface KpiTiempoCicloCiudadCategoria {
  provincia: string;
  ciudad: string;
  categoria: string;
  total_casos: number;
  promedio_horas: number;
  mediana_horas: number;
  minimo_horas: number;
  maximo_horas: number;
}

export interface KpiTiempoCicloSemanal {
  semana_inicio: string; // ISO date (inicio de semana)
  total_casos: number;
  promedio_horas: number;
  mediana_horas: number;
  minimo_horas: number;
  maximo_horas: number;
}

// ─── CRM & Campañas ──────────────────────────────────────────
export type CampaignStatus   = 'draft' | 'scheduled' | 'active' | 'paused' | 'completed';
export type CampaignChannel  = 'email' | 'sms' | 'push' | 'whatsapp';
export type CampaignProvider = 'Mailchimp' | 'Twilio' | 'Internal';
export type SyncStatus       = 'synced' | 'pending' | 'error';
export type SessionType      = 'venta' | 'capacitacion' | 'soporte';
export type SessionStatus    = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Campaign {
  id: string;
  name: string;
  subject: string;
  channel: CampaignChannel;
  status: CampaignStatus;
  audienceType: ClientType | 'ALL';
  totalRecipients: number;
  sentCount: number;
  openRate: number;
  clickRate: number;
  scheduledAt?: string;
  sentAt?: string;
  createdAt: string;
  createdBy: string;
  // ─── External Provider Data ──────────────────────────────────
  provider?: CampaignProvider;  // e.g. 'Mailchimp', 'Twilio', 'Internal'
  syncStatus?: SyncStatus;      // 'synced' | 'pending' | 'error'
  lastSyncedAt?: string;        // ISO timestamp of last sync
}

export interface SalesSession {
  id: string;
  title: string;
  type: SessionType;
  clientName: string;
  clientEmail: string;
  assignedTo: string;
  scheduledAt: string;
  durationMin: number;
  meetLink?: string;
  status: SessionStatus;
  notes?: string;
}

// ─── Monitoreo del Servicio ───────────────────────────────────
export type ServiceStatus = 'operational' | 'degraded' | 'outage' | 'maintenance';

export interface ServiceCheck {
  id: string;
  name: string;
  description: string;
  status: ServiceStatus;
  uptime: number;
  responseMs: number;
  lastChecked: string;
  incidents: number;
}

export interface ServiceLog {
  id: string;
  service: string;
  level: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  timestamp: string;
}

// ─── Seguridad & Auditoría ────────────────────────────────────
export type AuditAction =
  | 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGOUT'
  | 'USER_CREATED'  | 'USER_UPDATED' | 'USER_DELETED' | 'USER_SUSPENDED'
  | 'PASSWORD_RESET'
  | 'CLIENT_STATUS_CHANGED' | 'DOCUMENT_APPROVED' | 'DOCUMENT_REJECTED'
  | 'TICKET_CREATED' | 'TICKET_RESOLVED'
  | 'KPI_CREATED' | 'KPI_DELETED'
  | 'CAMPAIGN_SENT';

export interface AuditLog {
  id: string;
  action: AuditAction;
  actor: string;
  actorRole: string;
  target?: string;
  ip: string;
  userAgent: string;
  timestamp: string;
  details?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

// ─── Backend Identity Updates (FastAPI — Real Schema) ────────
export type IdentityUpdateStatus = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

/** Documento adjunto a una solicitud de identity-update */
export interface IdentityDocumento {
  id: number;
  tipo_documento: string;           // "COPIA_CEDULA", "RUC_DOC", etc.
  nombre_archivo?: string;
  mime_type?: string;
  orden?: number;
  estado?: string;                  // "PENDIENTE", "APROBADO", etc.
  created_at?: string;
}

/** Registro de solicitud de actualización de identidad (schema real del backend) */
export interface IdentityUpdateRecord {
  id: number;                       // solicitud_id para approve/reject
  cliente_id: number | null;        // !== null → Cliente Final
  proveedor_id: number | null;      // !== null → Comercio / Proveedor
  pre_tipo_identificacion: string | null;
  pre_numero_identificacion: string | null;
  pre_ruc: string | null;
  estado: IdentityUpdateStatus;
  es_registro_inicial: boolean;
  motivo_rechazo: string | null;
  revisado_por: number | null;
  fecha_revision: string | null;
  created_at: string;
  updated_at: string;
  documentos: IdentityDocumento[];
}

// ─── Mesa de Ayuda — Bank Accounts (Real Backend) ────────────
export interface BancoDetalle {
  id: number;
  nombre_banco: string;
  codigo_banco: string;
  estado: string;
}

export interface CuentaBancaria {
  id: number;
  banco_id: number;
  usuario_id: number;
  numero_cuenta: string;
  tipo_cuenta: string;
  nombre_titular: string;
  ci_ruc: string;
  email: string;
  estado: string; // 'ACTIVO', 'INACTIVO'
  banco: BancoDetalle;
  created_at: string;
  updated_at: string;
}

export interface ResetPasswordPayload {
  email: string;
  code: string;
  new_password: string;
}

export interface CuentaBancariaUpdatePayload {
  numero_cuenta?: string;
  tipo_cuenta?: string;
  nombre_titular?: string;
  ci_ruc?: string;
  email?: string;
}

export type CuentaSearchMode = 'usuario' | 'proveedor';

// ─── Nuevas Métricas de Negocio ──────────────────────────────
export interface MetricasNegocio {
  proveedor_id: number;
  nombre_comercial: string;
  total_ofertas_creadas: number;
  tiempo_respuesta_promedio_segundos: number;
  ventas_completadas: number;
  tasa_conversion_ofertas: number;
  tiempo_ciclo_promedio_segundos: number;
  pedidos_retiro_local: number;
  pedidos_domicilio: number;
  ingresos_totales: number;
  ticket_promedio: number;
  entregas_domicilio_evaluadas: number;
  tasa_cumplimiento_tiempos_envio: number;
}

export interface PaginatedMetricasNegocioResponse {
  items: MetricasNegocio[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}
