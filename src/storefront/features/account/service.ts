import { request, setToken, type BusinessUser } from "../../api.ts";
import type { ControllerContext } from "../../domain/types.ts";

export interface ProviderProfile {
  id: number;
  nombre_comercial?: string;
  estado: string;
  [key: string]: unknown;
}
interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user_id: number;
}
export async function loginBusiness(
  email: string,
  password: string,
): Promise<BusinessUser> {
  const login = await request<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password, origen: "pago_web" }),
  });
  if (
    !login.access_token ||
    !Number.isInteger(login.user_id) ||
    login.user_id < 1
  )
    throw new Error(
      "El servidor no devolvió una sesión válida. Inicia sesión nuevamente.",
    );
  const provider = await request<ProviderProfile>("/api/providers/", {
    headers: { Authorization: `Bearer ${login.access_token}` },
  });
  if (!Number.isInteger(provider.id) || provider.id < 1)
    throw new Error("No se encontró un perfil Mi Negocio para esta cuenta.");
  setToken(login.access_token, login.refresh_token);
  return {
    userId: login.user_id,
    providerId: provider.id,
    email,
    businessName: provider.nombre_comercial || "",
    providerState: provider.estado,
  };
}
export function sessionReady() {
  if (typeof window !== "undefined")
    window.dispatchEvent(new window.Event("business-session-ready"));
}
export async function perform(
  ctx: ControllerContext,
  button: HTMLElement | null,
  operation: () => Promise<void>,
  onError: (message: string) => void = ctx.operationError,
) {
  if (ctx.state().busy) return;
  const state = ctx.state(),
    label = button?.textContent;
  state.busy = true;
  button?.setAttribute("disabled", "");
  button?.setAttribute("aria-busy", "true");
  if (button) button.textContent = "Procesando…";
  try {
    await operation();
  } catch (error) {
    onError(
      error instanceof Error
        ? error.message
        : "No se pudo completar la solicitud.",
    );
  } finally {
    state.busy = false;
    if (button?.isConnected) {
      button.removeAttribute("disabled");
      button.removeAttribute("aria-busy");
      button.textContent = label || "";
    }
  }
}
