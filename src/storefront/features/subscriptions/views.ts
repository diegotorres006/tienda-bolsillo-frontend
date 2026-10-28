import type { AppState } from "../../domain/types.ts";
import { appNav, money, date } from "../../ui/journey-controls.ts";
import { heading, button, link, esc, shell } from "../../ui/index.ts";
import { backendPlanId, checkoutPending } from "../payments/model.ts";
export function subscriptions(state: AppState) {
  const subscription = state.serverSubscription;
  const pending = checkoutPending(state.checkout);
  const available = state.journey.catalog.plans
    .filter((p) => p.enabled)
    .sort((a, b) => a.months - b.months);
  return shell(
    "suscripciones",
    `${appNav()}${heading("Planes y Precios")}<section class="subscription-state"><h2>${esc(subscription?.plan_nombre || "Suscripción")}</h2><p>Estado: ${esc(subscription?.estado || "Sin consultar")}</p>${subscription?.fecha_vencimiento ? `<p>Vence: ${date(subscription.fecha_vencimiento.slice(0, 10))}</p>` : ""}${button("Actualizar estado", "flow-subscription-refresh", "secondary")}</section>${pending ? `<p class="notice info">Tienes un pago pendiente de consulta. ${link("Retomar pago pendiente", "pago", "button secondary")}</p>` : ""}${state.verification.status !== "approved" ? `<p class="notice info">Consulta el estado de tu revisión documental. ${link("Ver estado del registro", "solicitud", "text-link")}</p>` : ""}<div class="plan-grid">${available.map((plan) => `<article class="plan-card"><h2>${esc(plan.name)}</h2><p>Tarifas por lanzamiento</p><p class="plan-price">${money(state.journey.catalog.launchEnabled ? plan.launch : plan.normal)} <span>+ IVA</span></p><p>Precio regular <s>${money(plan.normal)}</s> + IVA</p>${button("Seleccionar plan", "flow-plan", "", `data-plan="${esc(plan.id)}" ${!pending && backendPlanId(plan.id) && state.verification.status === "approved" ? "" : "disabled"}`)}</article>`).join("")}</div>${available.some((plan) => backendPlanId(plan.id)) ? "" : '<p>Las opciones de pago no están disponibles en este momento. <a href="mailto:marketing@tiendabolsillo.com">Contacta con Tienda Bolsillo</a>.</p>'}<p>El estado y la vigencia de tu plan se consultan en el servidor.</p>`,
    state,
  );
}
