// Renderiza los horarios independientes de cada local con selectores de hora, minutos y AM/PM.

import type { Errors, Local } from "../../domain/types.ts";
import { typedEntries } from "../../shared/object.ts";
import { esc } from "../../ui/escape.ts";
import { icon } from "../../ui/icons.ts";
import { groups } from "../registration/model.ts";
import { timeParts } from "./hours.ts";

function timeField(
  label: string,
  path: string,
  value: string,
  closed: boolean,
  day: string,
) {
  const parts = timeParts(value);
  const options = (values: string[], selected: string) =>
    (!selected ? '<option value="" selected disabled>—</option>' : "") +
    values
      .map(
        (v) =>
          `<option value="${v}" ${v === selected ? "selected" : ""}>${v}</option>`,
      )
      .join("");
  const context = `${label === "Abre" ? "apertura" : "cierre"} de ${day}`;
  return `<div class="local-time" id="field-${path}" data-local-time="${path}" role="group" aria-labelledby="field-${path}-label" tabindex="-1"><span class="time-label" id="field-${path}-label">${label}${closed ? "" : ' <span class="required" aria-hidden="true">*</span>'}</span><button type="button" class="time-trigger" data-action="time-open" aria-label="Elegir hora de ${context}" aria-expanded="false" aria-controls="picker-${path}" ${closed ? "disabled" : ""}><span>${parts.hour ? `${parts.hour}:${parts.minute} <span class="time-period">${parts.period}</span>` : "Seleccionar hora"}</span>${icon("clock")}</button><div class="time-picker" id="picker-${path}" hidden><div class="time-column-labels" aria-hidden="true"><span>Hora</span><span>Min</span><span>Período</span></div><div class="time-columns"><select size="7" required aria-required="true" ${closed ? "disabled" : ""} data-time-draft="hour" aria-label="Hora de ${context}">${options(
    Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")),
    parts.hour,
  )}</select><select size="7" required aria-required="true" ${closed ? "disabled" : ""} data-time-draft="minute" aria-label="Minutos de ${context}">${options(
    Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")),
    parts.minute,
  )}</select><select size="7" required aria-required="true" ${closed ? "disabled" : ""} data-time-draft="period" aria-label="AM o PM de ${context}">${options(["AM", "PM"], parts.period)}</select></div><p class="error-text" data-time-error role="alert" hidden></p><div class="time-picker-actions"><button type="button" data-action="time-confirm" aria-label="Confirmar hora">${icon("check")}<span>Listo</span></button><button type="button" data-action="time-cancel" aria-label="Cancelar selección de hora">${icon("close")}<span>Cancelar</span></button></div></div><input type="hidden" name="${path}" value="${esc(value)}" ${closed ? "disabled" : ""}></div>`;
}

export function openingHours(local: Local, index: number, errors: Errors) {
  const prefix = `locals.${index}.hours`;
  return `<fieldset class="local-hours" id="field-${prefix}" tabindex="-1"><legend>Horario de atención <span class="required" aria-hidden="true">*</span></legend><p class="help">Abre al menos un grupo de días y completa apertura y cierre. Confirma cada hora con Listo. Marca Cerrado en los días sin atención.</p><div class="hours-list">${typedEntries(
    groups,
  )
    .map(([key, label]) => {
      const hours = local.hours[key];
      const path = prefix + "." + key;
      return `<div class="hours-row"><strong>${label}</strong><label class="checkbox-row"><input type="checkbox" id="field-${path}.closed" name="${path}.closed" ${hours.closed ? "checked" : ""}>Cerrado</label>${timeField("Abre", path + ".open", hours.open, hours.closed, label)}${timeField("Cierra", path + ".close", hours.close, hours.closed, label)}</div>`;
    })
    .join(
      "",
    )}</div>${errors[prefix] ? `<p class="error-text" role="alert">${esc(errors[prefix])}</p>` : ""}</fieldset>`;
}
