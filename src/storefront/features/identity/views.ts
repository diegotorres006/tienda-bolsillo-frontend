// Renderiza el estado de la solicitud y sus documentos.

import * as domain from "../../domain/base.ts";
import * as journeyDomain from "../../domain/journey.ts";
import type { AppState } from "../../domain/types.ts";
import { typedEntries } from "../../shared/object.ts";
import { appNav, date, labels } from "../../ui/journey-controls.ts";
import * as ui from "../../ui/index.ts";
import { bankPreview } from "../banking/views.ts";
const { esc: escapeHtml, button, link, heading, shell } = ui;
export function preview(state: AppState) {
  const journey = state.journey,
    t = journey.tax,
    legal = t.personType === "Persona jurídica";
  return `<section class="review-preview"><h2>Vista previa de la solicitud</h2><dl class="request-summary"><dt>Nombre comercial</dt><dd>${escapeHtml(state.business.businessName)}</dd><dt>Actividades comerciales</dt><dd>${
    domain.activities
      .filter((a) => (state.business.activityIds || []).includes(a.id))
      .map((a) => escapeHtml(a.name))
      .join(" · ") || "Pendiente"
  }</dd><dt>Tipo de persona</dt><dd>${escapeHtml(t.personType)}</dd><dt>${legal ? "Razón social de la compañía" : "Titular del RUC"}</dt><dd>${escapeHtml(legal ? t.legalName : journeyDomain.holderName(t))}</dd><dt>RUC</dt><dd>${escapeHtml(t.ruc)}</dd><dt>${legal ? "Constitución de la compañía / RUC" : "Inicio de actividad comercial / RUC"}</dt><dd>${date(t.activityStart)}</dd>${legal ? `<dt>Representante legal</dt><dd>${[t.representativeFirstName, t.representativeSecondName, t.representativeLastName, t.representativeMaternalName].filter(Boolean).map(escapeHtml).join(" ")} · ${escapeHtml(t.representativeId)}</dd>` : ""}<dt>Nacimiento del ${legal ? "representante" : "titular"}</dt><dd>${date(legal ? t.representativeBirthDate : t.birthDate)}</dd><dt>Documentación tributaria e identidad</dt><dd>${escapeHtml(t.rucDocument?.name || "Pendiente")} · ${escapeHtml(t.selfie?.name || "Pendiente")}</dd></dl>${journey.locals
    .map((l) => {
      const p = domain.geography.find((p) => p.id === l.provinceId),
        c = p?.cantons.find((c) => c.id === l.cantonId),
        parish = c?.parishes.find((p) => p.id === l.parishId);
      return `<article class="local-preview"><h3>${escapeHtml(l.name)}</h3><p>${escapeHtml(l.address)} · ${l.id === "matriz" ? "Matriz" : "Sucursal"} · ${l.ruc === undefined ? "mismo RUC" : "RUC"} ${escapeHtml(l.ruc ?? t.ruc)}</p><p class="help">${[p?.name, c?.name, parish?.name].filter(Boolean).map(escapeHtml).join(" · ")} · Ubicación: ${l.point ? l.point.lat + ", " + l.point.lng : "Pendiente"}</p><p class="help">${typedEntries(
        journeyDomain.groups,
      )
        .map(
          ([k, label]) =>
            label +
            ": " +
            (l.hours[k].closed
              ? "Cerrado"
              : l.hours[k].open + "–" + l.hours[k].close),
        )
        .join(
          " · ",
        )}</p><p class="help">Fotos: ${domain.photoKeys.map((k) => escapeHtml(domain.fileLabels[k]) + ": " + escapeHtml(l.photos[k]?.name || "Pendiente")).join(" · ")}</p></article>`;
    })
    .join(
      "",
    )}${bankPreview(journey.bank, "Cuenta principal")}${journey.extraBanks.map((v, i) => bankPreview(v, "Cuenta adicional " + (i + 1))).join("")}</section>`;
}
export function request(state: AppState) {
  const journey = state.journey,
    status = state.verification.status;
  const correctionSection =
    ["tributarios", "locales", "banca"][journey.reviewStep ?? 0] ||
    "tributarios";
  return shell(
    "perfil",
    `${appNav()}${heading("Estado del registro", "Consulta la revisión documental y los siguientes pasos.")}<section class="state-panel"><span class="status ${status === "approved" ? "approved" : ""}">${labels[status]}</span><p>${journey.reviewNote ? escapeHtml(journey.reviewNote) : status === "submitted" ? "La mesa de ayuda revisa la calidad y coherencia de los datos y documentos." : "Completa los pasos del registro para continuar."}</p></section>${journey.submitted ? preview({ ...state, business: journey.submitted.business || state.business, journey: { ...journey, ...journey.submitted } }) : state.verification.revision ? `<p>Solicitud ${state.verification.revision} recibida por Tienda Bolsillo.</p><ul>${(state.verification.files || []).map((name) => `<li>${escapeHtml(name)}</li>`).join("")}</ul>` : "<p>Aún no hay una solicitud enviada.</p>"}<div class="actions">${status !== "submitted" && status !== "approved" ? link(["rejected", "changes-requested"].includes(status) ? "Corregir y reenviar" : "Continuar registro", "identidad/" + correctionSection, "button secondary") : ""}${button("Actualizar estado", "flow-registration-refresh", "secondary")}${status === "approved" ? link("Ver Planes y Precios", "suscripciones", "button") : ""}</div>`,
    state,
  );
}
