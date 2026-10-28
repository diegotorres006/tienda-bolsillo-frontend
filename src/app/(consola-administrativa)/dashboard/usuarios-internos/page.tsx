'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/widgets/Button';
import { Badge } from '@/widgets/Badge';
import { Input } from '@/widgets/Input';
import { Modal, ConfirmModal } from '@/widgets/Modal';
import {
  ROLE_LABELS,
  STATUS_LABELS,
  ROLE_BADGE_VARIANT,
  STATUS_BADGE_VARIANT,
} from '@/lib/constants';
import {
  fetchInternalUsers,
  createInternalUser,
  updateInternalUserRoles,
  disableInternalUser,
  enableInternalUser
} from '@/lib/api';
import type { InternalUser, UserRole, AccountStatus } from '@/lib/types';

// ─── Helpers ─────────────────────────────────────────────────
const ALL_ROLES: UserRole[] = ['PLATFORM_ADMIN', 'SECURITY_ADMIN', 'SUPPORT_STAFF', 'AUDITOR', 'ANALYST'];
const ALL_STATUSES: AccountStatus[] = ['active', 'suspended', 'inactive', 'pending'];

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return iso;
  }
}

function AvatarCircle({ initials }: { initials: string }) {
  return (
    <div
      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
      style={{ background: 'linear-gradient(135deg, #6C63FF, #38BDF8)' }}
    >
      {initials}
    </div>
  );
}

const FRONTEND_TO_BACKEND_ROLE: Record<UserRole, string> = {
  'PLATFORM_ADMIN': 'ADMIN_PLATAFORMA',
  'SECURITY_ADMIN': 'ADMIN_SEGURIDAD',
  'SUPPORT_STAFF': 'SOPORTE_VENTAS',
  'AUDITOR': 'AUDITOR_SEGURIDAD',
  'ANALYST': 'ANALISTA_NEGOCIO'
};

const BACKEND_TO_FRONTEND_ROLE: Record<string, UserRole> = {
  'ADMIN_PLATAFORMA': 'PLATFORM_ADMIN',
  'ADMIN_SEGURIDAD': 'SECURITY_ADMIN',
  'SOPORTE_VENTAS': 'SUPPORT_STAFF',
  'AUDITOR_SEGURIDAD': 'AUDITOR',
  'ANALISTA_NEGOCIO': 'ANALYST'
};

// Mapeo seguro del backend al frontend
function mapBackendUser(u: any): InternalUser {
  let rawRoleStr = 'SUPPORT_STAFF';
  if (Array.isArray(u.roles) && u.roles.length > 0) {
    const r = u.roles[0];
    if (typeof r === 'string') rawRoleStr = r;
    else if (typeof r === 'object' && r !== null) rawRoleStr = r.rol || r.role || r.nombre || 'SUPPORT_STAFF';
  } else if (u.role) {
    if (typeof u.role === 'string') rawRoleStr = u.role;
    else if (typeof u.role === 'object' && u.role !== null) rawRoleStr = u.role.rol || u.role.role || u.role.nombre || 'SUPPORT_STAFF';
  }
  
  const finalRole = BACKEND_TO_FRONTEND_ROLE[rawRoleStr.toUpperCase()] || rawRoleStr;

  return {
    id: String(u.id ?? u.usuario_id ?? u.sub ?? Date.now()),
    fullName: u.nombre_completo ?? u.full_name ?? u.nombre ?? u.email ?? 'Desconocido',
    email: u.email ?? '',
    role: finalRole as UserRole,
    status: (u.estado === 'INACTIVO' || u.estado === 'SUSPENDIDO' || u.is_active === false || u.status === 'suspended') ? 'suspended' : 'active',
    department: u.departamento ?? u.department ?? 'General',
    phone: u.telefono ?? u.phone ?? undefined,
    createdAt: u.created_at ?? u.fecha_creacion ?? new Date().toISOString(),
    lastLogin: u.last_login ?? u.ultimo_acceso ?? undefined,
    avatarInitials: (u.nombre_completo ?? u.email ?? 'U').substring(0, 2).toUpperCase(),
  };
}

// ─── User Form (create / edit) ────────────────────────────────
interface UserFormData {
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
  phone: string;
  password: string;
}

const EMPTY_FORM: UserFormData = {
  fullName: '',
  email: '',
  role: 'SUPPORT_STAFF',
  department: '',
  phone: '',
  password: '',
};

type FormErrors = Partial<Record<keyof UserFormData, string>>;

interface UserFormProps {
  data: UserFormData;
  onChange: (data: UserFormData) => void;
  isEdit: boolean;
  errors: FormErrors;
}

function UserForm({ data, onChange, isEdit, errors }: UserFormProps) {
  const set = (field: keyof UserFormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onChange({ ...data, [field]: e.target.value });

  const selectClass =
    'w-full bg-surface-elevated text-text-primary border border-border rounded-md px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all';
  const inputDisabledClass = 'opacity-50 cursor-not-allowed bg-surface-hover';

  return (
    <div className="space-y-4">
      {isEdit && (
        <div className="p-3 mb-4 rounded-lg bg-warning/10 border border-warning/20 text-warning text-sm">
          <strong>Modo Edición:</strong> Por seguridad, solo se permite actualizar el <strong>Rol</strong> del usuario. Para modificar datos personales, el usuario debe hacerlo desde su perfil.
        </div>
      )}
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input 
          label="Nombre completo" 
          value={data.fullName} 
          onChange={set('fullName')} 
          error={errors.fullName} 
          placeholder="Ej: Juan Pérez" 
          disabled={isEdit}
        />
        <Input 
          label="Correo electrónico" 
          type="email" 
          value={data.email} 
          onChange={set('email')} 
          error={errors.email} 
          placeholder="usuario@empresa.com" 
          disabled={isEdit}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text-secondary">Rol <span className="text-danger">*</span></label>
          <select value={data.role} onChange={set('role')} className={selectClass}>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>
            ))}
          </select>
        </div>
        <Input 
          label="Departamento" 
          value={data.department} 
          onChange={set('department')} 
          placeholder="Ej: Tecnología" 
          disabled={isEdit}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input 
          label="Teléfono (opcional)" 
          value={data.phone} 
          onChange={set('phone')} 
          placeholder="+593 99 000 0000" 
          disabled={isEdit}
        />
      </div>

      {!isEdit && (
        <Input
          label="Contraseña temporal"
          type="password"
          value={data.password}
          onChange={set('password')}
          error={errors.password}
          placeholder="Mínimo 8 caracteres"
          hint="El usuario deberá cambiarla en su primer inicio de sesión."
        />
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function UsuariosInternosPage() {
  const { isReadOnly } = useAuth();

  // ── State: data ──
  const [users, setUsers] = useState<InternalUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ── State: filters ──
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState<UserRole | 'ALL'>('ALL');
  const [filterStatus, setFilterStatus] = useState<AccountStatus | 'ALL'>('ALL');

  // ── State: modals ──
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<InternalUser | null>(null);
  const [toggleUser, setToggleUser] = useState<InternalUser | null>(null);

  // ── State: form ──
  const [formData, setFormData] = useState<UserFormData>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  // ── Fetch ──
  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const apiRole = filterRole !== 'ALL' ? (FRONTEND_TO_BACKEND_ROLE[filterRole] || filterRole) : undefined;
      const data = await fetchInternalUsers(apiRole);
      const userList = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : (Array.isArray(data?.usuarios) ? data.usuarios : []));
      setUsers(userList.map(mapBackendUser));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al cargar usuarios internos.');
    } finally {
      setLoading(false);
    }
  }, [filterRole]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // ── Filtered list (client side for text search & status) ──
  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase().trim();
    return users.filter((u) => {
      const matchSearch = !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchStatus = filterStatus === 'ALL' || u.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [users, search, filterStatus]);

  // ── Validation ──
  const validate = (data: UserFormData, isEdit: boolean): boolean => {
    const errs: FormErrors = {};
    if (!isEdit) {
      if (!data.fullName.trim()) errs.fullName = 'El nombre es requerido.';
      if (!data.email.trim()) errs.email = 'El correo es requerido.';
      if (!data.department.trim()) errs.department = 'El departamento es requerido.';
      if (data.password.length < 8) errs.password = 'La contraseña debe tener al menos 8 caracteres.';
    }
    if (!data.role) errs.role = 'El rol es requerido.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Handlers ──
  const openCreate = () => {
    setFormData(EMPTY_FORM);
    setFormErrors({});
    setCreateOpen(true);
  };

  const openEdit = (u: InternalUser) => {
    setFormData({ 
      fullName: u.fullName, 
      email: u.email, 
      role: u.role, 
      department: u.department, 
      phone: u.phone ?? '', 
      password: '' 
    });
    setFormErrors({});
    setEditUser(u);
  };

  const handleSaveCreate = async () => {
    if (!validate(formData, false)) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const payload = {
        nombre_completo: formData.fullName,
        email: formData.email,
        roles: [FRONTEND_TO_BACKEND_ROLE[formData.role] || formData.role],
        departamento: formData.department,
        telefono: formData.phone || undefined,
        password: formData.password
      };
      await createInternalUser(payload);
      setCreateOpen(false);
      loadUsers(); // refresh
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al crear usuario');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editUser || !validate(formData, true)) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await updateInternalUserRoles(editUser.id, [FRONTEND_TO_BACKEND_ROLE[formData.role] || formData.role]);
      setEditUser(null);
      loadUsers(); // refresh
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al actualizar rol');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!toggleUser) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      if (toggleUser.status === 'active') {
        await disableInternalUser(toggleUser.id);
      } else {
        await enableInternalUser(toggleUser.id);
      }
      setToggleUser(null);
      loadUsers(); // refresh
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al cambiar estado.');
    } finally {
      setSaving(false);
    }
  };

  const selectClass = 'bg-surface-elevated text-text-primary border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all';

  return (
    <div className="space-y-6 fade-in">
      {/* Page header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Usuarios Internos</h2>
          <p className="text-sm text-text-muted mt-0.5">
            Gestión de empleados, colaboradores y terceros con acceso al portal.
          </p>
        </div>
        {!isReadOnly && (
          <Button
            id="btn-nuevo-usuario"
            variant="primary"
            onClick={openCreate}
            leftIcon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            }
          >
            Nuevo Usuario
          </Button>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-center gap-3 p-3 rounded-xl text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: 'var(--color-danger)' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
            <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
          <span className="flex-1">{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="text-danger hover:text-white transition-colors">✕</button>
        </div>
      )}

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            }
          />
        </div>
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value as UserRole | 'ALL')} className={selectClass}>
          <option value="ALL">Todos los roles</option>
          {ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as AccountStatus | 'ALL')} className={selectClass}>
          <option value="ALL">Todos los estados</option>
          {ALL_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>)}
        </select>
        <span className="text-xs text-text-muted">{filteredUsers.length} resultado{filteredUsers.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Usuario', 'Rol', 'Departamento', 'Estado', 'Creado', 'Último acceso', 'Acciones'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-text-muted text-sm">
                    Cargando usuarios...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-text-muted text-sm">
                    No se encontraron usuarios con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr
                    key={u.id}
                    className="table-row-hover"
                    style={{ borderBottom: '1px solid var(--color-border-subtle)' }}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <AvatarCircle initials={u.avatarInitials} />
                        <div>
                          <p className="text-sm font-medium text-text-primary">{u.fullName}</p>
                          <p className="text-xs text-text-muted">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge variant={ROLE_BADGE_VARIANT[u.role] || 'neutral'} size="sm">
                        {ROLE_LABELS[u.role] || u.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{u.department}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge variant={STATUS_BADGE_VARIANT[u.status] || 'neutral'} size="sm">
                        {STATUS_LABELS[u.status] || u.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted whitespace-nowrap">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-xs text-text-muted whitespace-nowrap">
                      {u.lastLogin ? formatDate(u.lastLogin) : <span className="text-text-disabled">Nunca</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {!isReadOnly ? (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEdit(u)}
                              title="Editar rol"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                              </svg>
                            </Button>
                            <Button
                              variant={u.status === 'active' ? 'warning' : 'success'}
                              size="sm"
                              onClick={() => setToggleUser(u)}
                              title={u.status === 'active' ? 'Suspender' : 'Activar'}
                            >
                              {u.status === 'active' ? (
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <circle cx="12" cy="12" r="10" /><line x1="10" y1="15" x2="10" y2="9" /><line x1="14" y1="15" x2="14" y2="9" />
                                </svg>
                              ) : (
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <circle cx="12" cy="12" r="10" /><polygon points="10,8 16,12 10,16 10,8" />
                                </svg>
                              )}
                            </Button>
                          </>
                        ) : (
                          <span className="text-xs text-text-disabled italic">Solo lectura</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal: Create ── */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo Usuario Interno"
        subtitle="Completa los datos para crear el acceso al portal."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={saving}>Cancelar</Button>
            <Button variant="primary" onClick={handleSaveCreate} loading={saving}>Crear Usuario</Button>
          </>
        }
      >
        <UserForm data={formData} onChange={setFormData} isEdit={false} errors={formErrors} />
      </Modal>

      {/* ── Modal: Edit ── */}
      <Modal
        isOpen={!!editUser}
        onClose={() => setEditUser(null)}
        title="Actualizar Permisos"
        subtitle={editUser ? `Modificando rol de: ${editUser.fullName}` : ''}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditUser(null)} disabled={saving}>Cancelar</Button>
            <Button variant="primary" onClick={handleSaveEdit} loading={saving}>Guardar Cambios</Button>
          </>
        }
      >
        <UserForm data={formData} onChange={setFormData} isEdit={true} errors={formErrors} />
      </Modal>

      {/* ── Modal: Toggle status confirm ── */}
      <ConfirmModal
        isOpen={!!toggleUser}
        onClose={() => setToggleUser(null)}
        onConfirm={handleToggleStatus}
        title={toggleUser?.status === 'active' ? 'Suspender Usuario' : 'Activar Usuario'}
        message={
          toggleUser?.status === 'active'
            ? `¿Deseas suspender a "${toggleUser?.fullName}"? No podrá acceder al portal hasta que se reactive su cuenta.`
            : `¿Deseas reactivar la cuenta de "${toggleUser?.fullName}"? Recuperará el acceso al portal según su rol.`
        }
        confirmLabel={toggleUser?.status === 'active' ? 'Suspender' : 'Activar'}
        loading={saving}
        variant={toggleUser?.status === 'active' ? 'warning' : 'warning'}
      />
    </div>
  );
}
