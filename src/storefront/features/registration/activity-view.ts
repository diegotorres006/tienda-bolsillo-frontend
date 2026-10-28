// Construye las categorías buscables y seleccionables del panel de actividad comercial.

import * as domain from "../../domain/base.ts";
import { esc } from "../../ui/escape.ts";
import { icon } from "../../ui/icons.ts";
export function activitiesPanel(selected: string[]) {
  return `<div class="field activity-search"><label class="sr-only" for="activity-search">Buscar categoría</label>${icon("search")}<input type="search" id="activity-search" placeholder="Buscar categoría…" autocomplete="off"></div><div class="activity-options" role="group" aria-label="Categorías comerciales">${domain.activities.map((activity) => `<label class="activity-option"><input type="checkbox" name="activity-choice" value="${esc(activity.id)}" ${selected.includes(activity.id) ? "checked" : ""}><span>${esc(activity.name)}</span><span class="activity-check" aria-hidden="true">${icon("check")}</span></label>`).join("")}<p class="help" id="activity-empty" role="status" hidden>No se encontraron categorías. Prueba otra búsqueda.</p></div><div class="activity-footer"><button type="button" class="button" data-action="activity-confirm" ${selected.length ? "" : "disabled"}>Confirmar</button></div>`;
}
