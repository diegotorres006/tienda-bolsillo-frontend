// Mantiene la selección provisional hasta confirmar el horario del local.

import type { FlowScope } from "../../app/journey/scope.ts";
import type { Actions } from "../../domain/types.ts";
import { hoursError, timeParts, timeValue } from "./hours.ts";

export function createHoursController(scope: FlowScope) {
  const { ctx, journey, get, set } = scope;
  function close(group: HTMLElement) {
    group.querySelector<HTMLElement>(".time-picker")!.hidden = true;
    const trigger = group.querySelector<HTMLButtonElement>(".time-trigger")!;
    trigger.setAttribute("aria-expanded", "false");
    trigger.focus();
  }
  const actions: Actions = {
    "time-open": (el) => {
      const group = el.closest<HTMLElement>("[data-local-time]")!;
      const picker = group.querySelector<HTMLElement>(".time-picker")!;
      if (!picker.hidden) return close(group);
      for (const other of document.querySelectorAll<HTMLElement>(
        "[data-local-time]",
      ))
        if (other !== group) close(other);
      const parts = timeParts(get<string>(journey(), group.dataset.localTime!));
      for (const select of group.querySelectorAll<HTMLSelectElement>(
        "[data-time-draft]",
      ))
        select.value = parts[select.dataset.timeDraft as keyof typeof parts];
      picker.hidden = false;
      group.querySelector<HTMLElement>("[data-time-error]")!.hidden = true;
      el.setAttribute("aria-expanded", "true");
      const hour = picker.querySelector<HTMLSelectElement>("select")!;
      hour.focus();
      picker.onkeydown = (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          close(group);
        }
      };
    },
    "time-cancel": (el) => close(el.closest<HTMLElement>("[data-local-time]")!),
    "time-confirm": (el) => {
      const group = el.closest<HTMLElement>("[data-local-time]")!;
      const value = (part: string) =>
        group.querySelector<HTMLSelectElement>(`[data-time-draft="${part}"]`)!
          .value;
      const selected = timeValue(
        value("hour"),
        value("minute"),
        value("period"),
      );
      const [, localIndex, , day, edge] = group.dataset.localTime!.split(".");
      const local = journey().locals[Number(localIndex)];
      const hours = local.hours;
      const key = day as keyof typeof hours;
      const opposite = edge === "open" ? hours[key].close : hours[key].open;
      const error = !selected
        ? "Selecciona hora, minutos y AM o PM."
        : opposite &&
            (edge === "open" ? selected >= opposite : selected <= opposite)
          ? "La apertura debe ser anterior al cierre."
          : undefined;
      if (error) {
        const message = group.querySelector<HTMLElement>("[data-time-error]")!;
        message.textContent = error;
        message.hidden = false;
        return;
      }
      set(journey(), group.dataset.localTime!, selected);
      ctx.render({ focus: false, field: group.id });
    },
  };
  return { actions, forms: {} };
}
