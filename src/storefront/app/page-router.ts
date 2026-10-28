import type { AppState, Previews } from "../domain/types.ts";
import {
  access,
  pending,
  recovery,
  registration,
} from "../features/account/views.ts";
import { notifications } from "../features/notifications/views.ts";
import {
  accountManagement,
  business,
  profile,
  profileForm,
} from "../features/profile/views.ts";
import { heading, link, shell } from "../ui/index.ts";
import { render as journey } from "./journey-router.ts";

export function render(route: string, state: AppState, urls: Previews): string {
  const page = journey(route, state, urls);
  if (page !== null) return page;
  if (route === "acceso") return access(state);
  if (["recuperar", "recuperar-codigo", "nueva-contrasena"].includes(route))
    return recovery(state, route);
  if (route === "registro") return registration(state);
  if (["correo-pendiente", "verificar"].includes(route)) return pending(state);
  if (route === "perfil") return profile(state);
  if (route === "editar-perfil") return profileForm(state);
  if (route === "mi-negocio") return business(state);
  if (route === "gestion-cuentas") return accountManagement(state);
  if (route === "notificaciones") return notifications(state);
  return shell(
    route,
    heading("Página no encontrada") +
      link("Volver a mi negocio", "inicio", "button"),
    state,
  );
}
