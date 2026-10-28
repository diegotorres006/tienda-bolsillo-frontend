// Renderiza los datos tributarios y los campos del titular o representante legal.

import * as domain from "../../domain/base.ts";
import * as journeyDomain from "../../domain/journey.ts";
import type { AppState, Previews } from "../../domain/types.ts";
import { typedEntries } from "../../shared/object.ts";
import { field, upload } from "../../ui/journey-controls.ts";
import * as ui from "../../ui/index.ts";
const { icon } = ui;
export function taxStep(state: AppState, urls: Previews) {
  const journey = state.journey;
  const t = journey.tax;
  return `<form id="flow-tax-form" class="tax-form" novalidate>${field(state, "Tipo de persona", "tax.personType", t.personType, { options: ["Persona natural", "Persona jurídica"] })}${
    t.personType
      ? `<div class="fields">${field(state, "RUC", "tax.ruc", t.ruc, { help: "Formato: 13 dígitos.", inputmode: "numeric", maxLength: 13, pattern: "[0-9]{13}" })}${field(state, t.personType === "Persona jurídica" ? "Fecha de constitución de la compañía / RUC" : "Fecha de inicio de actividad comercial / RUC", "tax.activityStart", t.activityStart, { type: "date", max: journey.today })}</div><div class="fields">${
          t.personType === "Persona jurídica"
            ? field(
                state,
                "Razón social de la compañía",
                "tax.legalName",
                t.legalName,
                {
                  help: "Nombre completo registrado de la persona jurídica; puede diferir del nombre comercial.",
                },
              )
            : typedEntries(journeyDomain.holderFields)
                .map(([k, label]) =>
                  field(state, label + " del titular", "tax." + k, t[k]),
                )
                .join("")
        }${t.personType !== "Persona jurídica" ? field(state, "Fecha de nacimiento del titular", "tax.birthDate", t.birthDate, { type: "date", max: journey.today }) + field(state, "Género del titular", "tax.gender", t.gender, { options: ["Masculino", "Femenino"] }) : ""}</div>${
          t.personType === "Persona jurídica"
            ? `<fieldset><legend>Representante legal</legend><div class="fields">${typedEntries(
                domain.representativeFields,
              )
                .map(([k, label]) =>
                  field(state, label, "tax." + k, t[k], {
                    type: k === "representativeBirthDate" ? "date" : "text",
                    max:
                      k === "representativeBirthDate"
                        ? journey.today
                        : undefined,
                    options:
                      k === "representativeGender"
                        ? ["Masculino", "Femenino"]
                        : undefined,
                    required: ![
                      "representativeSecondName",
                      "representativeMaternalName",
                    ].includes(k),
                  }),
                )
                .join("")}</div></fieldset>`
            : ""
        }<div class="upload-grid identity-uploads">${upload(state, "Documento de RUC activo", "tax.rucDocument", t.rucDocument, urls, false, true, { emptyIcon: "file", help: "Adjunta el documento de RUC activo." })}${upload(state, t.personType === "Persona jurídica" ? "Selfie del representante con documento de identidad" : "Selfie del titular con documento de identidad", "tax.selfie", t.selfie, urls, true, true, { emptyIcon: "selfie", help: "Toma una foto de tu rostro junto a tu documento de identidad, ambos visibles y legibles." })}</div>`
      : ""
  }<fieldset><legend>Datos comerciales</legend><div class="fields">${field(state, "Nombre comercial", "businessName", state.business.businessName, { full: true })}${field(state, "Elegir segmento o categoría comercial", "activityIds", state.business.activityIds, { options: domain.activities, multiple: true, full: true })}</div><p class="help">Solo se admiten negocios con RUC. El titular o representante debe tener al menos 18 años; una compañía puede registrarse desde su fecha de constitución.</p></fieldset><div class="actions"><button class="button" type="submit">Guardar y continuar ${icon("arrow")}</button></div></form>`;
}
