import type { AppState } from "../../domain/types.ts";
import {
  heading,
  button,
  field,
  link,
  summary,
  esc,
  shell,
  verificationNotice,
} from "../../ui/index.ts";
export const settings = [
  ["Editar perfil", "editar-perfil"],
  ["Mis Direcciones", "direcciones"],
  ["Cuentas bancarias", "cuentas-bancarias"],
  ["Planes y Precios", "suscripciones"],
  ["Mi Negocio", "mi-negocio"],
  ["Gestión de cuentas", "gestion-cuentas"],
  ["Notificaciones", "notificaciones"],
];
export function profile(state: AppState) {
  return shell(
    "perfil",
    `${heading(esc(state.business.businessName || "Mi perfil"))}${verificationNotice(state)}<nav class="settings-list" aria-label="Opciones de mi negocio">${settings.map(([label, route]) => link(label, route, "setting-row")).join("")}</nav><div class="actions">${button("Cerrar sesión", "logout", "secondary")}</div>`,
    state,
  );
}
export function business(state: AppState) {
  return shell(
    "mi-negocio",
    `${heading("Mi Negocio")}<dl class="request-summary"><dt>Nombre comercial</dt><dd>${esc(state.business.businessName)}</dd><dt>Correo</dt><dd>${esc(state.business.email)}</dd><dt>RUC</dt><dd>${esc(state.journey.tax.ruc || "Pendiente")}</dd></dl><div class="actions">${link("Editar datos del negocio", "identidad", "button secondary")}${link("Estado del registro", "solicitud", "button secondary")}</div>`,
    state,
  );
}
export function profileForm(state: AppState) {
  return shell(
    "editar-perfil",
    `${heading("Editar perfil")}${summary(state.errors)}<form id="profile-form" novalidate>${field("Nombre comercial", "businessName", state.profileDraft || state.business, state.errors, { full: true })}<p class="help">Los cambios de identidad y documentos se realizan desde el registro del negocio.</p><div class="actions"><button type="submit" class="button">Guardar cambios</button>${link("Cancelar", "perfil", "text-link")}</div></form>`,
    state,
  );
}
export function accountManagement(state: AppState) {
  return shell(
    "gestion-cuentas",
    `${heading("Gestión de cuentas")}<p>Cuenta: ${esc(state.currentUser?.email || state.business.email)}</p><div class="actions">${link("Cambiar contraseña", "recuperar", "button secondary")}${button("Cerrar sesión", "logout", "secondary")}</div><p><a href="/eliminacion-cuenta">Solicitar eliminación de la cuenta</a></p>`,
    state,
  );
}
