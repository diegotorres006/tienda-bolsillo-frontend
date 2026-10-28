// Abre el panel de actividades y aplica al formulario solo la selección confirmada.

import { activitiesPanel } from "./activity-view.ts";
import type { AppRuntime } from "../../app/runtime.ts";
import type { Actions, FormHandlers } from "../../domain/types.ts";
export function createActivityController(ctx: AppRuntime) {
  const { state, dialog, dialogContent, render, openDialog, closeDialog } = ctx;
  const forms: FormHandlers = {};
  const actions: Actions = {
    "activity-picker": (el) => {
      const form = el.closest("form"),
        values =
          form?.id === "registration-form"
            ? state().registration
            : form?.id === "profile-form"
              ? state().profileDraft
              : form?.id === "flow-tax-form"
                ? state().business
                : null;
      if (!values || !form) return;
      openDialog(
        "Actividad comercial",
        activitiesPanel(values.activityIds || []),
      );
      dialog.classList.add("activity-sheet");
      dialog.dataset.activityForm = form.id;
    },
    "activity-confirm": () => {
      const values =
        dialog.dataset.activityForm === "registration-form"
          ? state().registration
          : dialog.dataset.activityForm === "profile-form"
            ? state().profileDraft
            : dialog.dataset.activityForm === "flow-tax-form"
              ? state().business
              : null;
      if (!values) return;
      const selected = [
        ...dialogContent.querySelectorAll<HTMLInputElement>(
          '[name="activity-choice"]:checked',
        ),
      ].map((input) => input.value);
      if (!selected.length) return;
      values.activityIds = selected;
      if (state().registrationRequested) state().signupPayload = undefined;
      delete state().errors.activityIds;
      closeDialog(false);
      render({ focus: false, field: "field-activityIds" });
    },
  };
  return { forms, actions };
}
