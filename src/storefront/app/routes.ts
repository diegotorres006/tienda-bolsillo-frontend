// Define la lectura de rutas, sus requisitos de acceso y las secciones navegables.

import type { AppState } from "../domain/types.ts";

const publicPages = new Set([
  "web",
  "cpanel",
  "cuenta",
  "cliente",
  "acceso",
  "registro",
  "verificar",
  "correo-pendiente",
  "recuperar",
  "recuperar-codigo",
  "nueva-contrasena",
]);

export const anchorSections: ReadonlySet<string> = new Set([
  "account",
  "business",
  "location",
  "consent",
  "identification",
  "photos",
  "representative",
  "bank",
  "documents",
  "evolucion",
  "ventas",
  "respuestas",
  "entregas",
  "precios",
  "elige-cuenta",
  "descargar-app",
  "contacto",
]);

export function parseRoute(hash: string) {
  const parts = hash.replace(/^#/, "").split("/");
  return { page: parts[0] || "web", section: parts[1] || "" };
}

export function routeRedirect(page: string, state: AppState): string | null {
  if (page === "verificar" || page === "correo-pendiente") {
    if (!state.registrationAccepted) return "registro";
    if (!state.registrationRequested && !state.emailVerified)
      return "identidad";
    if (!state.signupPayload && !state.emailVerified) return "identidad";
    if (state.emailVerified) return "solicitud";
  }
  if (page === "recuperar-codigo" && !state.recovery.requested)
    return "recuperar";
  if (page === "nueva-contrasena" && !state.recovery.verified)
    return "recuperar";
  if (page === "identidad" && state.registrationAccepted) return null;
  if (!publicPages.has(page) && !state.authenticated) return "acceso";
  return null;
}
