// Conecta clics, formularios y eventos de navegación con los controladores.

import type { AppRuntime } from "../../app/runtime.ts";
import type { Actions, FormHandlers } from "../../domain/types.ts";
import { findElement } from "../../ui/dom.ts";
import type { JourneyController } from "../journey/controller.ts";
import { bindFields } from "./fields.ts";
export function bindEvents(
  ctx: AppRuntime,
  flow: JourneyController,
  actions: Actions,
  forms: FormHandlers,
  signal?: AbortSignal,
) {
  const { dialog, clearFiles, render, operationError, closeDialog } = ctx,
    $ = findElement;
  bindFields(ctx, flow, signal);
  document.addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const button =
        event.submitter || form.querySelector<HTMLElement>("[type=submit]");
      try {
        if (await flow.submit(form, button)) return;
        await forms[form.id]?.(form, button);
      } catch (error) {
        console.error("No se pudo completar la solicitud:", error);
        operationError(
          "No se pudo completar la acción. Revisa los datos e inténtalo de nuevo.",
        );
      }
    },
    { signal },
  );
  document.addEventListener(
    "click",
    async (event) => {
      if (!(event.target instanceof Element)) return;
      const mobileMenu =
        document.querySelector<HTMLDetailsElement>(".mobile-menu[open]");
      if (mobileMenu && !mobileMenu.contains(event.target))
        mobileMenu.open = false;
      if (event.target.closest(".skip-link")) {
        event.preventDefault();
        $("main-content")?.focus();
        return;
      }
      const section = event.target.closest<HTMLElement>("[data-section]");
      if (section) {
        event.preventDefault();
        section.closest("details.mobile-menu")?.removeAttribute("open");
        const target = $(section.dataset.section || "");
        if (target?.tagName === "DETAILS")
          (target as HTMLDetailsElement).open = true;
        target?.scrollIntoView();
        (
          target?.querySelector<HTMLElement>('[tabindex="-1"]') ||
          target?.querySelector<HTMLElement>("input,select,button")
        )?.focus({ preventScroll: true });
        return;
      }
      const target = event.target.closest<HTMLButtonElement>("[data-action]");
      if (!target || target.disabled) return;
      const action =
        flow.actions[target.dataset.action || ""] ||
        actions[target.dataset.action || ""];
      if (!action) return;
      event.preventDefault();
      try {
        await action(target);
      } catch (error) {
        console.error(
          "Acción local no completada:",
          error instanceof Error ? error.message : String(error),
        );
        operationError("No se pudo completar la acción. Inténtalo de nuevo.");
      }
    },
    { signal },
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      const menu =
        document.querySelector<HTMLDetailsElement>(".mobile-menu[open]");
      if (!menu) return;
      menu.open = false;
      menu.querySelector("summary")?.focus();
    },
    { signal },
  );
  dialog.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Tab") return;
      const controls = [
        ...dialog.querySelectorAll<HTMLElement>(
          'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => el.getClientRects().length);
      const first = controls[0],
        last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    },
    { signal },
  );
  dialog.addEventListener(
    "cancel",
    (event) => {
      event.preventDefault();
      closeDialog(true);
    },
    { signal },
  );
  window.addEventListener("hashchange", () => render(), { signal });
  window.addEventListener("pagehide", () => clearFiles(), { signal });
}
