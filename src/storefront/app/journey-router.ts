import type { AppState, Previews } from "../domain/types.ts";
import { home } from "../features/dashboard/views.ts";
import { request } from "../features/identity/views.ts";
import { web } from "../features/landing/views.ts";
import { addresses } from "../features/locations/views.ts";
import { checkout } from "../features/payments/views.ts";
import { wizard } from "../features/registration/views.ts";
import { bankEditor } from "../features/banking/views.ts";
import { subscriptions } from "../features/subscriptions/views.ts";
import * as ui from "../ui/index.ts";

export function render(
  route: string,
  state: AppState,
  urls: Previews,
): string | null {
  if (route === "web") return web(state);
  if (route === "inicio") return home(state);
  if (route === "identidad") return wizard(state, urls);
  if (route === "solicitud") return request(state);
  if (route === "suscripciones") return subscriptions(state);
  if (route === "pago") return checkout(state, urls);
  if (route === "direcciones") return addresses(state);
  if (route === "nueva-cuenta-bancaria")
    return ui.registrationShell(
      ui.heading("Agregar cuenta bancaria") +
        ui.summary(state.errors) +
        bankEditor(
          state,
          urls,
          "bankEditor",
          "flow-extra-bank-form",
          state.journey.bankEditor || {},
          true,
        ),
      state,
    );
  if (route === "cuentas-bancarias")
    return ui.shell(
      "perfil",
      ui.heading("Cuentas bancarias") +
        `<p>Principal: ${ui.esc(state.journey.bank.bank || "Pendiente")} · ${ui.esc(state.journey.bank.accountNumber || "Sin número")}</p>${state.journey.extraBanks.map((v) => `<p>${ui.esc(v.bank)} · ${ui.esc(v.accountNumber)}</p>`).join("")}<div class="actions">${ui.link("Editar cuenta principal", "identidad/banca", "button secondary")}${ui.link("Agregar cuenta", "nueva-cuenta-bancaria", "button")}</div>`,
      state,
    );
  return null;
}
