// Valida el contacto y prepara un correo que el usuario debe revisar y enviar.

import type { AppRuntime } from "../../app/runtime.ts";
import type { FormHandlers } from "../../domain/types.ts";
import { formField } from "../../ui/dom.ts";
import { email as validEmail } from "../../shared/value.ts";

export function createContactController(ctx: AppRuntime) {
  document.addEventListener(
    "input",
    (event) => {
      const input = event.target;
      if (
        !(input instanceof HTMLInputElement) ||
        !input.closest("#public-contact-form")
      )
        return;
      const draft = ctx.state().publicContactDraft;
      if (!Object.hasOwn(draft, input.name)) return;
      Reflect.set(draft, input.name, input.value);
      input.setCustomValidity("");
      input.removeAttribute("aria-invalid");
      const error = document.getElementById(input.id + "-error");
      if (error) {
        error.textContent = "";
        error.hidden = true;
      }
      const result = document.getElementById("public-contact-result");
      if (result) result.hidden = true;
    },
    { signal: ctx.signal },
  );
  const forms: FormHandlers = {
    "public-contact-form": (form) => {
      if (ctx.route().page !== "web") return;
      const result = document.getElementById("public-contact-result");
      if (result) result.hidden = true;
      const fields = Object.keys(ctx.state().publicContactDraft).map((name) =>
        formField<HTMLInputElement>(form, name),
      );
      for (const input of fields) {
        const value = input.value.trim();
        let error = "";
        if (!value) error = "Completa este campo.";
        else if (value.length > input.maxLength)
          error = `Usa como máximo ${input.maxLength} caracteres.`;
        else if (input.type === "email" && !validEmail(value))
          error = "Introduce un correo válido.";
        else if (
          input.type === "tel" &&
          (!/^\+?[\d ()-]+$/.test(value) ||
            !/^\d{7,15}$/.test(value.replace(/\D/g, "")))
        )
          error = "Introduce un número de celular válido.";
        input.setCustomValidity(error);
        const message = document.getElementById(input.id + "-error");
        if (message) {
          message.textContent = error;
          message.hidden = !error;
        }
        if (error) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      }
      const invalid = fields.find((input) => !input.validity.valid);
      if (invalid) {
        invalid.focus();
        return;
      }
      const draft = ctx.state().publicContactDraft;
      for (const input of fields)
        Reflect.set(draft, input.name, input.value.trim());
      const body = [
        `Mi Negocio: ${draft.businessName}`,
        `Nombre y Apellido: ${draft.fullName}`,
        `Correo electrónico: ${draft.email}`,
        `Celular: ${draft.phone}`,
        `Asunto: ${draft.interest}`,
      ].join("\r\n");
      const link = document.getElementById(
        "public-contact-email",
      ) as HTMLAnchorElement | null;
      if (!result || !link) return;
      link.href = `mailto:marketing@tiendabolsillo.com?subject=${encodeURIComponent(draft.interest)}&body=${encodeURIComponent(body)}`;
      result.hidden = false;
      link.focus();
    },
  };
  return { forms };
}
