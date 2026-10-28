import type { AppRuntime } from "../runtime.ts";
import type { JourneyController } from "../journey/controller.ts";
import { isFormControl, findElement } from "../../ui/dom.ts";
import {
  registrationCodeFormat,
  codeFormat,
  validEmail,
  validateNewPassword,
} from "../../domain/base.ts";

export function bindFields(
  ctx: AppRuntime,
  flow: JourneyController,
  signal?: AbortSignal,
) {
  document.addEventListener(
    "input",
    (event) => {
      const el = event.target;
      if (!isFormControl(el)) return;
      if (flow.input(el)) return;
      if (el.id === "activity-search") {
        const fold = (text: string) =>
          text
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase("es");
        let visible = 0;
        for (const option of ctx.dialogContent.querySelectorAll<HTMLElement>(
          ".activity-option",
        )) {
          option.hidden = !fold(option.textContent || "").includes(
            fold(el.value.trim()),
          );
          if (!option.hidden) visible++;
        }
        const empty = findElement("activity-empty");
        if (empty) empty.hidden = visible > 0;
        return;
      }
      if (el.name === "activity-choice") {
        const confirm = ctx.dialogContent.querySelector<HTMLButtonElement>(
          '[data-action="activity-confirm"]',
        );
        if (confirm)
          confirm.disabled = !ctx.dialogContent.querySelector(
            '[name="activity-choice"]:checked',
          );
        return;
      }
      if (el.id === "otp-code") {
        const verify = findElement<HTMLButtonElement>("verify-code");
        if (verify)
          verify.disabled = !(el.closest("#otp-form")
            ? registrationCodeFormat(el.value)
            : codeFormat(el.value));
        const error = findElement("otp-error");
        if (error) error.hidden = true;
        el.removeAttribute("aria-invalid");
        return;
      }
      if (!el.name || el.type === "file") return;
      const value =
        el instanceof HTMLInputElement && el.type === "checkbox"
          ? el.checked
          : el.value;
      const forms: [string, object][] = [
        ["registration-form", ctx.state().registration],
        ["access-form", ctx.state().access],
        ["recovery-form", ctx.state().recovery],
        ["new-password-form", ctx.state().newPassword],
      ];
      for (const [id, draft] of forms)
        if (el.closest("#" + id)) Reflect.set(draft, el.name, value);
      if (el.closest("#profile-form") && ctx.state().profileDraft)
        Reflect.set(ctx.state().profileDraft!, el.name, value);
      if (el.closest("#access-form")) {
        const button = findElement<HTMLButtonElement>("access-submit");
        if (button)
          button.disabled =
            !validEmail(ctx.state().access.email) ||
            !ctx.state().access.password;
      }
      if (el.closest("#new-password-form")) {
        const button = findElement<HTMLButtonElement>("new-password-submit");
        if (button)
          button.disabled =
            Object.keys(validateNewPassword(ctx.state().newPassword)).length >
            0;
      }
      if (ctx.state().errors[el.name]) {
        delete ctx.state().errors[el.name];
        el.removeAttribute("aria-invalid");
        (
          findElement("field-" + el.name + "-error") ||
          findElement("error-" + el.name)
        )?.remove();
      }
    },
    { signal },
  );
  document.addEventListener(
    "change",
    (event) => {
      const el = event.target;
      if (isFormControl(el)) flow.change(el);
    },
    { signal },
  );
}
