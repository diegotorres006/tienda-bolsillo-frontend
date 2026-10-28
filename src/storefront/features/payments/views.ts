import type { AppState, Previews } from "../../domain/types.ts";
import { appNav } from "../../ui/journey-controls.ts";
import { heading, button, link, esc, shell } from "../../ui/index.ts";
import { checkoutPending, paymentUrl } from "./model.ts";
export function checkout(state: AppState, _urls: Previews) {
  const payment = state.checkout;
  let content = heading("Pago de suscripción");
  if (!payment)
    content += `<p>No hay un pago seleccionado.</p>${link("Ver Planes y Precios", "suscripciones", "button")}`;
  else {
    const url = paymentUrl(payment.deeplink);
    content += `<p>Referencia: ${esc(payment.transaction_id)}</p><p role="status">${esc(payment.mensaje || "Pago pendiente de confirmación.")}</p><div class="actions">${checkoutPending(payment) ? `<a href="${esc(url)}" class="button" target="_blank" rel="noopener noreferrer">Ir al pago</a>` : link("Ver Planes y Precios", "suscripciones", "button")}${button("Consultar estado del pago", "flow-payment-verify", "secondary")}</div>${payment.status === "APPROVED" && payment.suscripcion_activada ? `<p>Pago confirmado. Tu suscripción está activa.</p><a class="button" href="#web/descargar-app">Descarga Tienda Bolsillo</a>` : ""}`;
  }
  return shell("pago", appNav() + content, state);
}
