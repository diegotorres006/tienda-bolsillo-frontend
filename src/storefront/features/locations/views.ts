// Muestra las direcciones de la matriz y las sucursales registradas.

import * as domain from "../../domain/base.ts";
import type { AppState } from "../../domain/types.ts";
import * as ui from "../../ui/index.ts";
const { esc: escapeHtml, button, link, heading, shell } = ui;
export function addresses(state: AppState) {
  return shell(
    "perfil",
    `${link("Volver al perfil", "perfil", "back-link")}${heading("Mis direcciones", "Ubicaciones de la matriz y de las sucursales registradas.")}<div class="local-addresses">${state.journey.locals
      .map((l) => {
        const p = domain.geography.find((p) => p.id === l.provinceId),
          c = p?.cantons.find((c) => c.id === l.cantonId),
          r = c?.parishes.find((r) => r.id === l.parishId);
        return `<article class="local-preview"><h2>${escapeHtml(l.name)}</h2><p class="help">${l.id === "matriz" ? "Local matriz" : "Sucursal"}</p><dl class="request-summary"><dt>Dirección</dt><dd>${escapeHtml(l.address || "Pendiente de completar")}</dd><dt>Provincia</dt><dd>${escapeHtml(p?.name || "Pendiente")}</dd><dt>Cantón</dt><dd>${escapeHtml(c?.name || "Pendiente")}</dd><dt>Parroquia</dt><dd>${escapeHtml(r?.name || "Pendiente")}</dd><dt>Punto del mapa</dt><dd>${l.point ? `<a href="https://www.openstreetmap.org/?mlat=${l.point.lat}&mlon=${l.point.lng}#map=17/${l.point.lat}/${l.point.lng}" target="_blank" rel="noopener noreferrer">${l.point.lat.toFixed(6)}, ${l.point.lng.toFixed(6)}</a>` : "Pendiente de seleccionar"}</dd></dl></article>`;
      })
      .join(
        "",
      )}</div><p class="help">Catálogo INEC 2026. Puedes actualizar cada local en la sección Locales y horarios del registro.</p><div class="actions">${button("Editar locales y horarios", "flow-edit-locals", "secondary")}</div>`,
    state,
  );
}
