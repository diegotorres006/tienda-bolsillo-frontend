// Genera controles de formulario y mensajes de validación reutilizables.

import type { Errors, FieldOptions, Option } from "../domain/types.ts";
import { esc } from "./escape.ts";
import { icon } from "./icons.ts";
export const button = (
  label: string,
  action: string,
  classes: string = "",
  attrs: string = "",
) =>
  `<button type="button" class="${classes === "text-link" ? "text-link" : "button " + classes}" data-action="${action}" ${attrs}>${label}</button>`;
export const link = (
  label: string,
  route: string,
  classes: string = "button secondary",
) => `<a class="${classes}" href="#${route}">${label}</a>`;
export const heading = (
  title: string,
  description: string = "",
  extra: string = "",
) =>
  `<div class="page-heading"><h1 tabindex="-1">${title}</h1>${description ? `<p>${description}</p>` : ""}${extra}</div>`;
export function summary(errors: Errors) {
  return Object.keys(errors || {}).length
    ? '<div class="error-summary" id="error-summary" tabindex="-1" role="alert"><p>Completa o corrige los campos señalados para continuar.</p></div>'
    : "";
}
export function field(
  label: string,
  key: string,
  values: object,
  errors: Errors,
  opts: FieldOptions = {},
) {
  const id = "field-" + key,
    error = errors?.[key],
    required = opts.required !== false,
    description = [opts.help ? id + "-help" : "", error ? id + "-error" : ""]
      .filter(Boolean)
      .join(" ");
  const attrs = `id="${id}" name="${key}" ${required ? 'aria-required="true"' : ""} ${description ? `aria-describedby="${description}"` : ""} ${error ? 'aria-invalid="true"' : ""} ${opts.disabled ? "disabled" : ""} ${opts.readonly ? "readonly" : ""}`;
  const val = Reflect.get(values, key) || "";
  let control;
  if (opts.multiple && opts.options) {
    const selected = opts.options.filter(
      (o): o is Option =>
        typeof o !== "string" && Array.isArray(val) && val.includes(o.id),
    );
    return `<div class="field ${opts.full ? "full" : ""}"><label for="${id}">${label}${required ? ' <span class="required" aria-hidden="true">*</span>' : ""}</label><button type="button" id="${id}" class="activity-trigger" data-action="activity-picker" aria-haspopup="dialog" aria-controls="dialog" aria-describedby="${id}-help${error ? " " + id + "-error" : ""}" ${error ? 'aria-invalid="true"' : ""} ${opts.disabled ? "disabled" : ""}>${icon("grid")}<span class="${selected.length ? "" : "muted"}">${esc(selected.length === 1 ? selected[0].name : selected.length ? selected.length + " actividades seleccionadas" : "Seleccionar actividades")}</span>${icon("chevron")}</button>${selected.map((o) => `<input type="hidden" name="${key}" value="${esc(o.id)}">`).join("")}<p class="help" id="${id}-help">Selecciona una o varias actividades y pulsa Confirmar.</p>${error ? `<p class="error-text" id="${id}-error">${esc(error)}</p>` : ""}</div>`;
  }
  if (opts.options || opts.optionGroups) {
    const options = (values: (string | Option)[]) =>
      values
        .map((o) => {
          const value = typeof o === "string" ? o : o.id,
            name = typeof o === "string" ? o : o.name;
          return `<option value="${esc(value)}" ${val === value ? "selected" : ""}>${esc(name)}</option>`;
        })
        .join("");
    control = `<select ${attrs}><option value="">${esc(opts.placeholder || "Seleccionar")}</option>${opts.optionGroups ? opts.optionGroups.map((group) => `<optgroup label="${esc(group.label)}">${options(group.options)}</optgroup>`).join("") : options(opts.options || [])}</select>`;
  } else {
    const input = `<input ${attrs} type="${opts.type || "text"}" ${opts.type === "number" ? 'step="any"' : ""} value="${esc(val)}" ${opts.autocomplete ? `autocomplete="${opts.autocomplete}"` : ""} ${opts.inputmode ? `inputmode="${opts.inputmode}"` : ""}${opts.maxLength !== undefined ? ` maxlength="${opts.maxLength}"` : ""}${opts.pattern ? ` pattern="${esc(opts.pattern)}"` : ""}${opts.max ? ` max="${esc(opts.max)}"` : ""}>`;
    control =
      opts.type === "password"
        ? `<div class="input-with-action">${input}<button type="button" data-action="password" data-for="${id}" aria-label="Mostrar ${esc(label.toLowerCase())}" aria-pressed="false">${icon("eye")}</button></div>`
        : input;
  }
  return `<div class="field ${opts.full ? "full" : ""}"><label for="${id}">${label}${required ? ' <span class="required" aria-hidden="true">*</span>' : ""}</label>${control}${opts.help ? `<p class="help" id="${id}-help">${opts.help}</p>` : ""}${error ? `<p class="error-text" id="${id}-error">${esc(error)}</p>` : ""}</div>`;
}
export function filePreview(
  url: string,
  type: string | undefined,
  label: string,
) {
  const source = esc(url),
    description = esc(label);
  // El enlace permite consultar el PDF cuando el navegador no admite el visor integrado.
  return type === "application/pdf"
    ? `<object class="pdf-preview" data="${source}#page=1&view=Fit&toolbar=0&navpanes=0" type="application/pdf" title="Vista previa de ${description}" tabindex="-1"><p>Vista previa no disponible. Usa «Abrir PDF completo».</p></object><a class="text-link pdf-open" href="${source}" target="_blank" rel="noopener noreferrer" aria-label="Abrir PDF de ${description} en otra pestaña">Abrir PDF completo</a>`
    : `<img src="${source}" alt="Vista previa de ${description}">`;
}
