import type { AppState } from "../../domain/types.ts";
import { appNav } from "../../ui/journey-controls.ts";
import {
  heading,
  link,
  shell,
  verificationNotice,
  esc,
} from "../../ui/index.ts";
export function home(state: AppState) {
  return shell(
    "inicio",
    `${appNav()}${heading(esc(state.business.businessName || "Mi Negocio"))}${verificationNotice(state)}<section><h2>Administrar mi negocio</h2><div class="actions">${link("Mi perfil", "perfil", "button secondary")}${link("Mis direcciones", "direcciones", "button secondary")}${link("Cuentas bancarias", "cuentas-bancarias", "button secondary")}${link("Planes y Precios", "suscripciones", "button secondary")}</div></section>`,
    state,
  );
}
