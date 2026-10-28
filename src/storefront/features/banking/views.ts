// Renderiza el registro y la consulta bancaria del recorrido actual.

import type { AppState, BankAccount, Previews } from "../../domain/types.ts";
import { institutionGroups } from "./institutions.ts";
import { field, upload } from "../../ui/journey-controls.ts";
import * as ui from "../../ui/index.ts";
const { esc: escapeHtml, link, icon } = ui;
export function bankEditor(
  state: AppState,
  urls: Previews,
  prefix: string,
  id: string,
  v: BankAccount,
  extra: boolean = false,
) {
  return `<form id="${id}" novalidate><div class="fields">${field(state, "Institución financiera", prefix + ".bank", v.bank, { optionGroups: institutionGroups.map((group) => ({ label: group.label, options: [...group.names] })), help: "Selecciona una entidad del catálogo bancario.", full: true })}${field(state, "Tipo de cuenta", prefix + ".accountType", v.accountType, { options: v.institutionType === "Banco" ? ["Ahorro", "Corriente"] : ["Ahorro"] })}${field(state, "Número de cuenta", prefix + ".accountNumber", v.accountNumber)}${field(state, "Nombre del titular", prefix + ".holderName", v.holderName)}${field(state, "Cédula del titular", prefix + ".holderId", v.holderId)}${field(state, "Correo electrónico (opcional)", prefix + ".bankEmail", v.bankEmail, { type: "email", required: false })}</div><div class="upload-grid">${upload(state, "Certificado bancario", prefix + ".bankCertificate", v.bankCertificate, urls)}</div><div class="actions bank-save-actions"><button class="button" type="submit">${extra ? "Registrar cuenta adicional" : "Guardar cuenta principal y continuar"}</button>${extra ? link("Cancelar", "identidad/banca", "text-link") : `<div class="bank-additional-heading"><h3>Cuentas adicionales (${state.journey.extraBanks.length})</h3>${link(icon("plus") + "<span>Agregar cuenta</span>", "nueva-cuenta-bancaria", "button secondary")}</div>`}</div></form>`;
}
export function bankPreview(v: BankAccount, title: string) {
  return `<article class="local-preview"><h3>${escapeHtml(title)}</h3><dl class="request-summary"><dt>Institución</dt><dd>${escapeHtml(v.institutionType)} · ${escapeHtml(v.bank || "Pendiente")}</dd><dt>Cuenta</dt><dd>${escapeHtml(v.accountType)} · ${escapeHtml(v.accountNumber || "Pendiente")}</dd><dt>Titular y cédula</dt><dd>${escapeHtml(v.holderName)} · ${escapeHtml(v.holderId)}</dd><dt>Correo opcional</dt><dd>${escapeHtml(v.bankEmail || "No indicado")}</dd><dt>Documentos</dt><dd>${escapeHtml(v.bankCertificate?.name || "Certificado pendiente")}</dd></dl></article>`;
}
