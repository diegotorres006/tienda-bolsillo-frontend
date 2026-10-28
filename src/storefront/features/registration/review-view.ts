// Presenta la solicitud editable por sección antes del envío documental.

import type { AppState, Previews } from "../../domain/types.ts";
import { preview } from "../identity/views.ts";
import { button } from "../../ui/controls.ts";
export function reviewStep(state: AppState, _urls: Previews) {
  return `<div class="preview-edit-actions">${["Editar datos tributarios", "Editar locales y horarios", "Editar información bancaria"].map((label, step) => button(label, "flow-step", "secondary small", `data-step="${step}"`)).join("")}</div>${preview(state)}<form id="flow-review-form" novalidate><div class="actions"><button class="button" type="submit">Enviar solicitud a revisión</button></div><p class="help">Podrás elegir una suscripción después de la aprobación documental.</p></form>`;
}
