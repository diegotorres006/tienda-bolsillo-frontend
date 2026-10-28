export interface BusinessUser {
  userId: number;
  providerId: number;
  email: string;
  businessName: string;
  providerState: string;
}

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://api.tiendabolsillo.com"
).replace(/\/$/, "");
const tokenKey = "tb_business_token";
const refreshKey = "tb_business_refresh";
function storage() {
  return typeof sessionStorage !== "undefined"
    ? sessionStorage
    : typeof window !== "undefined"
      ? window.sessionStorage
      : null;
}
export function getToken() {
  return storage()?.getItem(tokenKey) ?? null;
}
export function getRefreshToken() {
  return storage()?.getItem(refreshKey) ?? null;
}
export function setToken(token: string, refreshToken?: string) {
  storage()?.setItem(tokenKey, token);
  if (refreshToken) storage()?.setItem(refreshKey, refreshToken);
}
export function clearSession() {
  storage()?.removeItem(tokenKey);
  storage()?.removeItem(refreshKey);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (typeof options.body === "string" && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token && !headers.has("Authorization"))
    headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError(
      "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
      0,
    );
  }
  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    throw new ApiError(
      "El servidor devolvió una respuesta no válida.",
      response.status,
    );
  }
  if (!response.ok) {
    const detail =
      data && typeof data === "object" && "detail" in data
        ? data.detail
        : undefined;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail
              .map((item: { msg?: string }) => item.msg || "")
              .filter(Boolean)
              .join(". ")
          : `No se pudo completar la solicitud (${response.status}).`;
    throw new ApiError(message || "Los datos no son válidos.", response.status);
  }
  if (response.status !== 204 && data === undefined)
    throw new ApiError(
      "El servidor devolvió una respuesta vacía.",
      response.status,
    );
  return data as T;
}
