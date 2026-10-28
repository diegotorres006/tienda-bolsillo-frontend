// Gestiona la sesión en memoria, la navegación, los diálogos y las peticiones.

import { render as renderPage } from "./page-router.ts";
import type {
  DialogOptions,
  Errors,
  Previews,
  RenderOptions,
} from "../domain/types.ts";
import { findElement, requireElement } from "../ui/dom.ts";
import * as ui from "../ui/index.ts";
import { clone } from "../shared/value.ts";
import { anchorSections, parseRoute, routeRedirect } from "./routes.ts";
import { createInitialState } from "./state.ts";
interface RouteHooks {
  before(page: string, section: string): void;
  openOTP(): void;
  otpReady(): void;
}
export function createRuntime(signal?: AbortSignal) {
  const $ = findElement;
  const app = requireElement("app"),
    dialog = requireElement<HTMLDialogElement>("dialog"),
    dialogContent = requireElement("dialog-content");
  let generation = 0,
    returnFocus: HTMLElement | null = null,
    afterClose: (() => void) | null = null,
    toastTimer: ReturnType<typeof setTimeout> | undefined,
    otpTimer: ReturnType<typeof setInterval> | undefined;
  const previews: Previews = {},
    localFiles: Record<string, File> = {};
  let state = createInitialState(),
    currentRoute = "";
  const visited: string[] = [];
  let hooks: RouteHooks;
  const route = () => parseRoute(location.hash);
  function go(page: string) {
    if (signal?.aborted) return;
    if (location.hash === "#" + page) render();
    else location.hash = page;
  }
  function back() {
    if (route().page === "identidad" && state.journey.step > 0) {
      state.journey.step--;
      go("identidad");
      return;
    }
    visited.pop();
    let previous = visited.pop();
    if (
      state.authenticated &&
      previous &&
      /^(web|registro|acceso|cuenta|verificar|correo-pendiente|recuperar)/.test(
        previous,
      )
    )
      previous = undefined;
    go(
      previous ||
        (state.authenticated
          ? route().page === "inicio"
            ? "perfil"
            : "inicio"
          : "web"),
    );
  }
  function toast(message: string) {
    clearTimeout(toastTimer);
    $("toast")!.textContent = message;
    toastTimer = setTimeout(() => {
      $("toast")!.textContent = "";
    }, 5500);
  }
  function clearFiles() {
    for (const url of Object.values(previews)) URL.revokeObjectURL(url);
    for (const key of Object.keys(previews)) delete previews[key];
    for (const key of Object.keys(localFiles)) delete localFiles[key];
  }
  function reset() {
    generation++;
    clearFiles();
    clearInterval(otpTimer);
    state = createInitialState();
    visited.length = 0;
    document.documentElement.style.removeProperty("--base");
    document.documentElement.style.removeProperty("--font");
  }
  function closeDialog(runCallback = true) {
    const cb = afterClose;
    afterClose = null;
    if (route().page !== "recuperar-codigo") clearInterval(otpTimer);
    if (dialog.open) dialog.close();
    dialog.classList.remove("activity-sheet", "guide-dialog");
    delete dialog.dataset.activityForm;
    dialogContent.replaceChildren();
    if (runCallback && cb) cb();
    else if (returnFocus?.isConnected) returnFocus.focus();
  }
  function openDialog(
    title: string,
    body: string,
    { onClose = null, focus = null }: DialogOptions = {},
  ) {
    closeDialog(false);
    returnFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    afterClose = onClose;
    dialogContent.innerHTML = `<div class="dialog-heading"><h2 id="dialog-title">${title}</h2><button class="icon-button" type="button" data-action="dialog-close" aria-label="Cerrar diálogo">${ui.icon("close")}</button></div><div class="dialog-body">${body}</div>`;
    dialog.showModal();
    const target = focus
      ? dialogContent.querySelector<HTMLElement>(focus)
      : dialogContent.querySelector<HTMLElement>("button,input,select,a");
    target?.focus();
  }
  function notice(title: string, body: string) {
    openDialog(
      title,
      `<p>${body}</p><div class="actions">${ui.button("Entendido", "dialog-close", "secondary")}</div>`,
    );
  }
  function render({ focus = true, field = null }: RenderOptions = {}) {
    if (signal?.aborted) return;
    const r = route();
    const redirect = routeRedirect(r.page, state);
    if (redirect) {
      go(redirect);
      return;
    }
    hooks.before(r.page, r.section);
    if (currentRoute !== r.page) {
      if (state.busy) {
        generation++;
        state.busy = false;
      }
      state.errors = {};
      closeDialog(false);
      if (r.page === "editar-perfil")
        state.profileDraft = clone(state.business);
      if (currentRoute === "nueva-contrasena") {
        state.recovery.verified = false;
        state.newPassword = {};
      }
      currentRoute = r.page;
    }
    app.innerHTML = renderPage(r.page, state, previews);
    const fullRoute = r.page + (r.section ? "/" + r.section : "");
    if (visited.at(-1) !== fullRoute) visited.push(fullRoute);
    if (r.page !== "web") {
      app
        .querySelector("main")
        ?.insertAdjacentHTML(
          "afterbegin",
          '<button type="button" class="back-link flow-back" data-action="go-back">' +
            ui.icon("back") +
            " Regresar</button>",
        );
    }
    const h1 = app.querySelector("h1");
    document.title =
      (h1?.textContent || "Tienda Bolsillo") + " · Tienda Bolsillo";
    if (field)
      requestAnimationFrame(() => $(field)?.focus({ preventScroll: true }));
    else if (focus) {
      h1?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    if (r.section && anchorSections.has(r.section))
      requestAnimationFrame(() => {
        const section = $(r.section);
        section?.scrollIntoView({ block: "start" });
        section
          ?.querySelector<HTMLElement>("input,select,button")
          ?.focus({ preventScroll: true });
      });
    if (r.page === "verificar") hooks.openOTP();
    if (r.page === "recuperar-codigo") {
      hooks.otpReady();
      clearInterval(otpTimer);
      otpTimer = setInterval(hooks.otpReady, 250);
    }
  }
  function showErrors(errors: Errors) {
    state.errors = errors;
    render({ focus: false });
    $("error-summary")?.focus();
  }
  function operationError(message: string) {
    openDialog(
      "No se pudo completar la acción",
      `<p>${ui.esc(message)}</p><div class="actions">${ui.button("Volver e intentar de nuevo", "dialog-close", "secondary")}</div>`,
    );
  }
  function addEvent(text: string, target = "") {
    state.events.unshift({ text, target, read: false });
  }
  function cancelPending() {
    generation++;
    state.busy = false;
  }
  function startOtpTimer(callback: () => void) {
    clearInterval(otpTimer);
    otpTimer = setInterval(callback, 250);
  }
  return {
    signal,
    state: () => state,
    app,
    dialog,
    dialogContent,
    previews,
    localFiles,
    route,
    go,
    back,
    toast,
    clearFiles,
    reset,
    closeDialog,
    openDialog,
    notice,
    render,
    showErrors,
    operationError,
    addEvent,
    cancelPending,
    startOtpTimer,
    dispose() {
      generation++;
      clearTimeout(toastTimer);
      clearInterval(otpTimer);
      closeDialog(false);
      clearFiles();
      document.documentElement.style.removeProperty("--base");
      document.documentElement.style.removeProperty("--font");
    },
    connect(value: RouteHooks) {
      hooks = value;
    },
  };
}
export type AppRuntime = ReturnType<typeof createRuntime>;
