// Compone las cuatro etapas del formulario de registro de Mi Negocio.

import type { AppState, Previews } from "../../domain/types.ts";
import {
  button,
  heading,
  registrationShell,
  summary,
  esc,
} from "../../ui/index.ts";
import { bankStep } from "./bank-view.ts";
import { localsStep } from "./locals-view.ts";
import { reviewStep } from "./review-view.ts";
import { taxStep } from "./tax-view.ts";
export const steps = [
  "Datos tributarios",
  "Locales y horarios",
  "Información bancaria",
  "Vista previa y envío",
];
export function wizard(state: AppState, urls: Previews) {
  const journey = state.journey;
  const renderStep = [taxStep, localsStep, bankStep, reviewStep][journey.step];
  const body = renderStep ? renderStep(state, urls) : "";
  return registrationShell(
    `${heading("Completa registro Mi Negocio", "Los campos con * son obligatorios.")}<ol class="stepper">${steps.map((title, i) => `<li>${button(i + 1 + ". " + title, "flow-step", i === journey.step ? "" : "secondary", `data-step="${i}" aria-current="${i === journey.step ? "step" : "false"}"`)}</li>`).join("")}</ol>${summary(state.errors)}${journey.reviewNote ? `<p class="notice warning">Observación de revisión: ${esc(journey.reviewNote)}</p>` : ""}${body}`,
    state,
  );
}
