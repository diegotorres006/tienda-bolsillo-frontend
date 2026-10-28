// Renderiza matriz y sucursales en el orden de ubicación, dirección, fotos y horarios.

import * as domain from "../../domain/base.ts";
import type { AppState, Previews } from "../../domain/types.ts";
import { field, upload } from "../../ui/journey-controls.ts";
import { esc, icon, button } from "../../ui/index.ts";
import { openingHours } from "../locations/hours-view.ts";
import { locationParishes } from "./service.ts";

export function localsStep(state: AppState, urls: Previews) {
  const journey = state.journey;
  const index = journey.editingLocal;
  const local = journey.locals[index];
  const prefix = "locals." + index;
  const province = domain.geography.find((p) => p.id === local.provinceId);
  const canton = province?.cantons.find((c) => c.id === local.cantonId);
  const parishes = locationParishes(local);
  const hasParish = parishes.options.some((p) => p.id === local.parishId);
  const pointError = state.errors[prefix + ".point"];
  const tabs = journey.locals
    .map((l, i) =>
      button(
        esc(l.name || (i ? "Sucursal " + i : "Local matriz")),
        "flow-local-select",
        i === index ? "" : "secondary",
        `data-index="${i}" aria-pressed="${i === index}"`,
      ),
    )
    .join("");
  if (index > 0)
    return `<div class="local-tabs">${tabs}</div><h2>${esc(local.name)}</h2><p>${esc(local.address)}</p><p>Para actualizar la documentación de esta sucursal, contacta a Tienda Bolsillo.</p><a class="button secondary" href="mailto:marketing@tiendabolsillo.com">Solicitar actualización de sucursal</a>`;
  const photos = domain.photoKeys
    .map((key) =>
      upload(
        state,
        domain.fileLabels[key],
        prefix + ".photos." + key,
        local.photos[key],
        urls,
        true,
      ),
    )
    .join("");

  return `<div class="local-tabs" role="group" aria-label="Locales del negocio">${tabs}${button("Agregar sucursal", "flow-local-add", "secondary")}</div>
    <p class="help">Cada sucursal parte del RUC de la matriz y conserva sus propios datos, fotos y horarios. Puedes ajustar su RUC sin modificar el de la matriz.</p>
    <form id="flow-local-form" class="locals-form" novalidate>
      <div class="fields">
        ${field(state, "Nombre del local", prefix + ".name", local.name)}
        ${field(state, index ? "RUC de la sucursal" : "RUC del negocio", index ? prefix + ".ruc" : "local-ruc", index ? (local.ruc ?? journey.tax.ruc) : journey.tax.ruc, { readonly: !index, required: Boolean(index), inputmode: "numeric", maxLength: 13, pattern: "[0-9]{13}" })}
        ${field(state, "Provincia", prefix + ".provinceId", local.provinceId, { options: domain.geography })}
        ${field(state, "Cantón", prefix + ".cantonId", local.cantonId, { options: province?.cantons || [], disabled: !province })}
        ${field(state, "Parroquia", prefix + ".parishId", local.parishId, { options: parishes.options, disabled: !canton || parishes.loading || Boolean(parishes.error) })}
      </div>
      ${canton && parishes.loading ? '<p role="status">Cargando parroquias…</p>' : ""}
      ${canton && !parishes.loading && (parishes.error || !parishes.options.length) ? `<p role="alert">${esc(parishes.error || "No hay parroquias disponibles para este cantón.")}</p>${button("Volver a cargar parroquias", "flow-location-refresh", "secondary")}` : ""}
      <section class="local-location" aria-labelledby="local-location-title">
        <h3 id="local-location-title">Ubicación del local <span class="required" aria-hidden="true">*</span></h3>
        <p class="help" id="local-map-hint">Selecciona primero la provincia, el cantón y la parroquia. Ubica el local en OpenStreetMap o usa tu ubicación. El punto del mapa es obligatorio.</p>
        <button class="local-map" id="field-${prefix}.point" type="button" data-action="flow-map" data-index="${index}" aria-describedby="local-map-hint${pointError ? " local-map-error" : ""}" ${pointError ? 'aria-invalid="true"' : ""} ${hasParish ? "" : "disabled"}>${icon("pin")}<span>${local.point ? "Punto seleccionado: " + local.point.lat.toFixed(4) + ", " + local.point.lng.toFixed(4) : "Seleccionar la ubicación del local"}</span></button>
        ${pointError ? `<p class="error-text" id="local-map-error">${esc(pointError)}</p>` : ""}
      </section>
      ${field(state, "Dirección", prefix + ".address", local.address, { full: true })}
      <fieldset><legend>Fotos del establecimiento</legend><div class="upload-grid">${photos}</div></fieldset>
      ${openingHours(local, index, state.errors)}
      <div class="actions"><button class="button" type="submit">Guardar local y continuar</button>${index ? button("Quitar esta sucursal", "flow-local-remove", "secondary", `data-index="${index}"`) : ""}</div>
    </form>`;
}
