// Proporciona campos, adjuntos y etiquetas para el registro y la contratación.

import type {
  AppState,
  Attachment,
  FieldOptions,
  Previews,
} from "../domain/types.ts";
import * as ui from "./index.ts";
const { esc: escapeHtml, icon, button, link } = ui;
export const money = (c: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    c / 100,
  );
export const date = (v: string | undefined) =>
  v ? v.split("-").reverse().join("/") : "—";
export const labels: Record<string, string> = {
  incomplete: "Borrador",
  submitted: "Pendiente de revisión",
  approved: "Aprobado",
  rejected: "Rechazado",
  "changes-requested": "Requiere corrección",
};
export function field(
  state: AppState,
  label: string,
  key: string,
  value: unknown,
  opts: FieldOptions = {},
) {
  const markup = ui.field(
    escapeHtml(label),
    key,
    { [key]: value },
    state.errors,
    opts,
  );
  return opts.required === false
    ? markup
    : markup.replace(/<(input|select|textarea)\b/g, "<$1 required");
}
export function upload(
  state: AppState,
  label: string,
  path: string,
  value: Attachment | null | undefined,
  urls: Previews,
  photo: boolean = false,
  required: boolean = true,
  options: { emptyIcon?: string; help?: string } = {},
) {
  return `<div class="upload-field"><label class="upload-label" for="field-${path}">${escapeHtml(label)}${required ? ' <span class="required">*</span>' : ""}</label><div class="upload-box ${value ? "has-file" : ""}">${value && urls[path] ? ui.filePreview(urls[path], value.type, label) : icon(value ? "file" : options.emptyIcon || "upload")}<strong>${escapeHtml(value?.name || "Seleccionar " + (photo ? "imagen" : "documento"))}</strong><span class="help">${photo ? "JPG o PNG · hasta 10 MB" : "PDF, JPG o PNG · hasta 10 MB"}</span><input id="field-${path}" type="file" data-flow-file="${path}" accept="${photo ? "image/jpeg,image/png" : "application/pdf,image/jpeg,image/png"}" aria-label="${escapeHtml(label)}" aria-required="${required}" aria-describedby="field-${path}-hint${state.errors[path] ? " field-" + path + "-error" : ""}" ${state.errors[path] ? 'aria-invalid="true"' : ""}></div><p class="help" id="field-${path}-hint">${options.help ? escapeHtml(options.help) : required ? "Obligatorio en este formulario." : "Opcional."}</p>${value ? button("Quitar", "flow-file-remove", "text-link", `data-path="${path}"`) : ""}${state.errors[path] ? `<p class="error-text" id="field-${path}-error">${escapeHtml(state.errors[path])}</p>` : ""}</div>`;
}
export const paymentLabels: Record<string, string> = {
  draft: "Por pagar",
  pending: "Comprobante en revisión",
  paid: "Pago confirmado",
  rejected: "Pago rechazado",
  cancelled: "Pago cancelado",
};
export function appNav() {
  return `<nav class="journey-links" aria-label="Módulos de Mi Negocio">${[
    ["identidad", "Registro"],
    ["solicitud", "Estado"],
    ["suscripciones", "Suscripciones"],
    ["perfil", "Perfil"],
  ]
    .map(([r, t]) => link(t, r, "text-link"))
    .join("")}</nav>`;
}
