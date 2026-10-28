import type { FlowScope } from "../../app/journey/scope.ts";
import type { Actions } from "../../domain/types.ts";
import { perform } from "../account/service.ts";
import { loadSubscription } from "../subscriptions/model.ts";
import {
  backendPlanId,
  checkoutPending,
  clearCheckout,
  requestCheckout,
  restoreCheckout,
  saveCheckout,
  verifyCheckout,
} from "./model.ts";
export function createPaymentsController({ ctx, state }: FlowScope) {
  const actions: Actions = {
    "flow-subscription-refresh": async (button) => {
      await perform(ctx, button, async () => {
        state().serverSubscription = await loadSubscription();
        ctx.render({ focus: false });
      });
    },
    "flow-plan": async (button) => {
      const current = state();
      const providerId = current.currentUser?.providerId;
      if (
        !providerId ||
        !state().authenticated ||
        state().verification.status !== "approved"
      ) {
        ctx.notice(
          "Revisión documental pendiente",
          "Consulta el estado de tu registro antes de contratar un plan.",
        );
        return;
      }
      current.checkout ||= restoreCheckout(providerId);
      if (checkoutPending(current.checkout)) {
        ctx.go("pago");
        return;
      }
      const plan = backendPlanId(button.dataset.plan || "");
      if (!plan) {
        ctx.notice(
          "Pago no disponible",
          "Contacta a marketing@tiendabolsillo.com para consultar las opciones de contratación.",
        );
        return;
      }
      await perform(ctx, button, async () => {
        const payment = await requestCheckout(plan);
        if (state() !== current || state().currentUser?.providerId !== providerId)
          return;
        current.checkout = payment;
        if (!saveCheckout(providerId, payment))
          ctx.toast(
            "No se pudo guardar la referencia del pago. Mantén esta página abierta hasta consultar su resultado.",
          );
        ctx.go("pago");
      });
    },
    "flow-payment-verify": async (button) => {
      const current = state();
      const payment = current.checkout;
      if (!payment) return;
      await perform(ctx, button, async () => {
        const result = await verifyCheckout(payment.transaction_id);
        if (state() !== current || current.checkout !== payment) return;
        Object.assign(payment, result);
        if (!checkoutPending(payment) && current.currentUser)
          clearCheckout(current.currentUser.providerId);
        if (result.status === "APPROVED" && result.suscripcion_activada)
          state().serverSubscription = await loadSubscription();
        ctx.render({ focus: false });
      });
    },
  };
  return { actions, forms: {} };
}
