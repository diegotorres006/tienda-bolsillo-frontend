import type { AppState } from "../domain/types.ts";
import { link } from "./controls.ts";
import { esc } from "./escape.ts";
import { icon } from "./icons.ts";

export const status = (state: AppState) =>
  state.verification.status === "submitted"
    ? ["En revisión", ""]
    : state.verification.status === "changes-requested"
      ? ["Cambios solicitados", ""]
      : state.verification.status === "rejected"
        ? ["Solicitud rechazada", ""]
        : state.verification.status === "approved"
          ? ["Documentos aprobados", "approved"]
          : ["Perfil incompleto", ""];

export function header(
  state: AppState,
  publicPage = false,
  {
    showAccountLinks = true,
    showAdminLink = false,
    navigationMarkup = "",
  } = {},
) {
  const unread = state.events.filter((event) => !event.read).length;
  const account = showAccountLinks
    ? link(
        state.authenticated ? "Mi Negocio" : "Iniciar sesión",
        state.authenticated ? "inicio" : "acceso",
        "text-link",
      )
    : "";
  const adminAccess = showAdminLink
    ? `<a class="admin-access" href="/login" aria-label="Abrir C panel" title="C panel">C panel</a>`
    : "";
  const businessLinks =
    link("Mi Negocio", "inicio", "text-link") +
    link("Perfil", "perfil", "text-link") +
    link("Estado del registro", "solicitud", "text-link") +
    link("Planes y Precios", "suscripciones", "text-link");
  const mobileLinks = publicPage
    ? navigationMarkup +
        (adminAccess
          ? `<div class="mobile-account-actions">${account}${adminAccess}</div>`
          : account) ||
      (state.authenticated
        ? businessLinks
        : link("Datos de la cuenta", "registro", "text-link"))
    : businessLinks;
  return `<header class="header"><a class="wordmark" href="#${state.authenticated ? "inicio" : "web"}" aria-label="Tienda Bolsillo, inicio"><span class="brand-logo" aria-hidden="true"></span><span class="brand-name">Tienda Bolsillo</span></a>${publicPage ? navigationMarkup : ""}<div class="header-actions">${publicPage ? account + adminAccess : `<a class="avatar icon-button" href="#perfil" aria-label="Abrir perfil del negocio">${esc((state.business.businessName || "T").charAt(0).toUpperCase())}</a><a class="icon-button" href="#notificaciones" aria-label="Abrir notificaciones, ${unread} sin leer">${icon("bell")}${unread ? `<span>${unread}</span>` : ""}</a>`}</div><details class="mobile-menu"><summary aria-label="Menú principal"><span class="menu-open-icon" aria-hidden="true">${icon("menu")}</span><span class="menu-close-icon" aria-hidden="true">${icon("close")}</span></summary><nav aria-label="Menú móvil">${mobileLinks}</nav></details></header>`;
}

export function shell(_route: string, content: string, state: AppState) {
  return (
    header(state) +
    `<div class="app-layout"><main id="main-content" class="main" tabindex="-1">${content}</main></div>`
  );
}

export function registrationShell(content: string, state: AppState) {
  return (
    header(state, true, { showAccountLinks: false }) +
    `<main id="main-content" class="registration-main" tabindex="-1">${content}</main>`
  );
}

export function verificationNotice(state: AppState) {
  const [label] = status(state);
  const target =
    state.verification.status === "approved"
      ? "suscripciones"
      : ["submitted", "rejected", "changes-requested"].includes(
            state.verification.status,
          )
        ? "solicitud"
        : "identidad";
  return `<a class="notice verification-notice" href="#${target}"><div><h2>${label}</h2><p>${state.verification.status === "approved" ? "Consulta los planes disponibles para tu negocio." : "Consulta el estado y continúa con el registro de tu negocio."}</p><span class="text-link">${state.verification.status === "approved" ? "Ver Planes y Precios" : "Continuar registro"}</span></div>${icon("chevron")}</a>`;
}
