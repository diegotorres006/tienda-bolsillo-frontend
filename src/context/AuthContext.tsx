'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import type { AuthUser, UserRole } from '@/lib/types';
import {
  API_BASE_URL,
  TOKEN_KEY,
  USER_KEY,
  decodeJwtPayload,
  isTokenExpired,
} from '@/lib/api';

// ─── Mapeo de rol_id del backend → roles del frontend ────────
const ROLE_MAP: Record<number, UserRole> = {
  1: 'PLATFORM_ADMIN',
  2: 'SECURITY_ADMIN',
  3: 'SUPPORT_STAFF',
  4: 'AUDITOR',
  5: 'ANALYST',
};

// ─── Context Shape ────────────────────────────────────────────
interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  /** Returns null on success, error message string on failure */
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => void;
  /** Check if the current user has one of the given roles */
  hasRole: (...roles: UserRole[]) => boolean;
  /** Check if the current user is read-only (AUDITOR or ANALYST) */
  isReadOnly: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Helpers ──────────────────────────────────────────────────

/**
 * Genera iniciales del avatar a partir del nombre completo.
 * "Carlos Mendoza" → "CM"
 */
function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

const BACKEND_TO_FRONTEND_ROLE: Record<string, UserRole> = {
  'ADMIN_PLATAFORMA': 'PLATFORM_ADMIN',
  'ADMINISTRADOR': 'PLATFORM_ADMIN',
  'ADMIN_SEGURIDAD': 'SECURITY_ADMIN',
  'SOPORTE_VENTAS': 'SUPPORT_STAFF',
  'SOPORTE': 'SUPPORT_STAFF',
  'AUDITOR_SEGURIDAD': 'AUDITOR',
  'ANALISTA_NEGOCIO': 'ANALYST',
  'CONSULTOR': 'ANALYST',
};

function extractFrontendRole(data: Record<string, unknown>): UserRole {
  // 1. Verificar array 'roles'
  if (Array.isArray(data.roles) && data.roles.length > 0) {
    const r = data.roles[0];
    const roleStr = typeof r === 'string' ? r : (typeof r === 'object' && r !== null ? (r.rol || r.role || r.nombre) : null);
    if (roleStr && BACKEND_TO_FRONTEND_ROLE[roleStr.toUpperCase()]) {
      return BACKEND_TO_FRONTEND_ROLE[roleStr.toUpperCase()];
    }
  }

  // 2. Verificar string o object en 'role'
  if (typeof data.role === 'string' && BACKEND_TO_FRONTEND_ROLE[data.role.toUpperCase()]) {
    return BACKEND_TO_FRONTEND_ROLE[data.role.toUpperCase()];
  }
  if (typeof data.role === 'object' && data.role !== null) {
    const r = data.role as any;
    const roleStr = r.rol || r.role || r.nombre;
    if (roleStr && BACKEND_TO_FRONTEND_ROLE[roleStr.toUpperCase()]) {
      return BACKEND_TO_FRONTEND_ROLE[roleStr.toUpperCase()];
    }
  }

  // 3. Fallback a rol_id (legacy)
  const rolId = typeof data.rol_id === 'number' ? data.rol_id : null;
  if (rolId && ROLE_MAP[rolId]) return ROLE_MAP[rolId];

  // 4. Default por seguridad: si no sabemos qué es, le damos un rol de menos privilegios
  return 'SUPPORT_STAFF';
}

/**
 * Construye el objeto AuthUser a partir del payload del JWT
 * y/o los datos que retorne el backend.
 */
function buildAuthUser(data: Record<string, unknown>): AuthUser {
  const role = extractFrontendRole(data);

  const fullName =
    (data.nombre_completo as string) ??
    (data.full_name as string) ??
    (data.nombre as string) ??
    (data.email as string) ??
    'Usuario';

  const email = (data.email as string) ?? '';

  const department =
    (data.departamento as string) ??
    (data.department as string) ??
    (role === 'PLATFORM_ADMIN' ? 'Administración' : 'General');

  return {
    id: String(data.id ?? data.user_id ?? data.sub ?? ''),
    fullName,
    email,
    role,
    avatarInitials: getInitials(fullName),
    department,
  };
}

// ─── Provider ─────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // ── Rehidratación: restaurar sesión desde localStorage ──────
  useEffect(() => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const savedUser = localStorage.getItem(USER_KEY);

      if (token && savedUser && !isTokenExpired(token)) {
        setUser(JSON.parse(savedUser) as AuthUser);
      } else {
        // Token expirado o inexistente → limpiar
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    setHydrated(true);
  }, []);

  // ── Login Real ──────────────────────────────────────────────
  const login = useCallback(async (email: string, password: string): Promise<string | null> => {

    // ── Validación local antes de llamar al backend ───────────
    if (!email.includes('@') || !email.includes('.')) {
      return 'Ingresa un correo electrónico válido (ej: usuario@dominio.com).';
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      // ── Errores HTTP específicos ────────────────────────────
      if (!res.ok) {
        const status = res.status;

        // Intentar leer mensaje del backend de forma segura
        let backendMsg = '';
        try {
          const errorBody = await res.json();

          // FastAPI retorna `detail` como string O como array de objetos
          // Ejemplo array: [{ type, loc, msg, input, ctx }]
          if (typeof errorBody.detail === 'string') {
            backendMsg = errorBody.detail;
          } else if (Array.isArray(errorBody.detail) && errorBody.detail.length > 0) {
            // Extraer los mensajes legibles del array de validación
            backendMsg = errorBody.detail
              .map((err: { msg?: string }) => typeof err.msg === 'string' ? err.msg : '')
              .filter(Boolean)
              .join('. ');
          } else if (typeof errorBody.message === 'string') {
            backendMsg = errorBody.message;
          } else if (typeof errorBody.error === 'string') {
            backendMsg = errorBody.error;
          }
        } catch {
          // El backend no devolvió JSON válido
        }

        switch (status) {
          case 401:
            return 'Correo o contraseña incorrectos. Verifica tus datos e intenta nuevamente.';
          case 403:
            return 'Tu cuenta no tiene permisos para acceder. Contacta al Administrador.';
          case 404:
            return 'Credenciales inválidas o usuario no registrado. Verifica tu correo e intenta nuevamente.';
          case 422:
            return backendMsg
              ? `Dato no válido: ${backendMsg}`
              : 'Los datos enviados no son válidos. Revisa el formato del correo electrónico.';
          case 429:
            return 'Demasiados intentos de inicio de sesión. Espera unos minutos e intenta de nuevo.';
          case 500:
          case 502:
          case 503:
            return 'El servidor no está disponible en este momento. Por favor intenta más tarde.';
          default:
            return backendMsg || `Error inesperado (código ${status}). Intenta nuevamente.`;
        }
      }

      // ── Respuesta exitosa (200 OK) ──────────────────────────
      const data = await res.json();

      // Extraer el JWT
      const token: string =
        (data.access_token as string) ??
        (data.token as string) ??
        '';

      if (!token) {
        return 'Respuesta del servidor inválida. No se recibió el token de acceso.';
      }

      // Decodificar payload del JWT para obtener datos del usuario
      const jwtPayload = decodeJwtPayload(token);

      // ── Validación estricta de Rol Administrativo (Bloqueo de Seguridad) ──
      console.log("[Auth Debug] Datos del usuario recibidos:", { rawResponse: data, decodedJwt: jwtPayload });

      let isAuthorized = false;
      const adminRoles = [
        'ADMINISTRADOR', 'PLATFORM_ADMIN', 'ADMIN_PLATAFORMA',
        'SECURITY_ADMIN', 'ADMIN_SEGURIDAD',
        'SUPPORT_STAFF', 'SOPORTE_VENTAS', 'SOPORTE',
        'AUDITOR', 'AUDITOR_SEGURIDAD',
        'ANALYST', 'ANALISTA_NEGOCIO', 'CONSULTOR'
      ];
      
      const payload = jwtPayload || {};
      
      // Verificar en array 'roles' del JWT o en la respuesta directa (data.roles)
      const rawRoles = Array.isArray(payload.roles) ? payload.roles : Array.isArray(data.roles) ? data.roles : null;
      if (rawRoles) {
        isAuthorized = rawRoles.some((r: unknown) => adminRoles.includes(String(r).toUpperCase()));
      } 
      // Verificar en string 'role' del JWT o en la respuesta directa
      else if (typeof payload.role === 'string') {
        isAuthorized = adminRoles.includes(payload.role.toUpperCase());
      }
      else if (typeof data.role === 'string') {
        isAuthorized = adminRoles.includes(data.role.toUpperCase());
      }
      // Verificar por 'rol_id' del JWT (1-5 son admin según ROLE_MAP)
      else if (typeof payload.rol_id === 'number') {
        isAuthorized = [1, 2, 3, 4, 5].includes(payload.rol_id);
      }
      // Verificar datos nivel raíz (data.rol_id)
      else if (typeof data.rol_id === 'number') {
        isAuthorized = [1, 2, 3, 4, 5].includes(data.rol_id);
      }

      if (!isAuthorized) {
        return 'Acceso denegado. Este portal es de uso exclusivo para el personal administrativo autorizado.';
      }

      // Guardar token en localStorage solo si pasó la validación
      localStorage.setItem(TOKEN_KEY, token);

      // Construir perfil combinando datos de la respuesta y del JWT
      const profileSource: Record<string, unknown> = {
        ...(jwtPayload ?? {}),
        ...(typeof data.user === 'object' && data.user !== null ? (data.user as Record<string, unknown>) : {}),
        // Campos de nivel raíz del response (tienen prioridad)
        ...(data.email ? { email: data.email } : {}),
        ...(data.rol_id !== undefined ? { rol_id: data.rol_id } : {}),
        ...(data.nombre_completo ? { nombre_completo: data.nombre_completo } : {}),
        ...(data.id !== undefined ? { id: data.id } : {}),
        ...(data.roles !== undefined ? { roles: data.roles } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
      };

      const authUser = buildAuthUser(profileSource);

      // Guardar perfil en localStorage para rehidratación
      localStorage.setItem(USER_KEY, JSON.stringify(authUser));

      setUser(authUser);
      return null; // éxito

    } catch (err: unknown) {
      // Error de red (no se pudo conectar al servidor)
      console.error('[AuthContext] Login error:', err);

      if (err instanceof TypeError) {
        return 'No se pudo conectar con el servidor. Verifica tu conexión a internet o intenta más tarde.';
      }

      return 'Ocurrió un error inesperado al iniciar sesión. Intenta nuevamente.';
    }
  }, []);

  // ── Logout ──────────────────────────────────────────────────
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);



  // ── Role checks ─────────────────────────────────────────────
  const hasRole = useCallback(
    (...roles: UserRole[]): boolean => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  const isReadOnly = useMemo(
    () => !!(user && (user.role === 'AUDITOR' || user.role === 'ANALYST')),
    [user]
  );

  // ── Context value ───────────────────────────────────────────
  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      login,
      logout,
      hasRole,
      isReadOnly,
    }),
    [user, login, logout, hasRole, isReadOnly]
  );

  // No renderizar hijos hasta que se complete la rehidratación
  // para evitar flash de login-screen en sesiones activas
  if (!hydrated) {
    return null;
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ─── Hook ─────────────────────────────────────────────────────
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
