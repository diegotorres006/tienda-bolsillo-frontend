// Presenta la cuenta bancaria principal y las cuentas adicionales del registro.

import type { AppState, Previews } from "../../domain/types.ts";
import * as ui from "../../ui/index.ts";
import { bankEditor } from "../banking/views.ts";
const { esc: escapeHtml, button } = ui;
export function bankStep(state: AppState, urls: Previews) {
  const journey = state.journey;
  return `<p class="muted">Registra la cuenta bancaria principal del negocio. Puedes agregar cuentas adicionales de forma independiente.</p>${bankEditor(state, urls, "bank", "flow-bank-form", journey.bank)}<section class="bank-additional-list" aria-label="Cuentas adicionales">${journey.extraBanks.map((v, i) => `<div class="record-row"><span>${escapeHtml(v.bank)} · ${escapeHtml(v.accountNumber)}</span>${button("Quitar", "flow-bank-remove", "text-link", `data-index="${i}"`)}</div>`).join("")}</section>`;
}
