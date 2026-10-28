import { request } from "../../api.ts";
import type { AppState } from "../../domain/types.ts";

type Checkout = NonNullable<AppState["checkout"]>;
function storage() {
  return typeof sessionStorage !== "undefined"
    ? sessionStorage
    : typeof window !== "undefined"
      ? window.sessionStorage
      : null;
}

function checkoutData(value: unknown, providerId?: number): Checkout {
  if (!value || typeof value !== "object")
    throw Error("La pasarela no devolvió un pago válido.");
  const { transaction_id, deeplink } = value as Partial<Checkout>;
  const reference =
    typeof transaction_id === "string"
      ? /^SUB-([1-9]\d*)-[A-F\d]{8}$/i.exec(transaction_id)
      : null;
  if (
    !reference ||
    !Number.isSafeInteger(Number(reference[1])) ||
    (providerId !== undefined && Number(reference[1]) !== providerId) ||
    typeof deeplink !== "string"
  )
    throw Error("La pasarela no devolvió un pago válido.");
  return { transaction_id: reference[0], deeplink: paymentUrl(deeplink) };
}

export function restoreCheckout(providerId: number): AppState["checkout"] {
  if (!Number.isSafeInteger(providerId) || providerId < 1) return undefined;
  try {
    const value = storage()?.getItem("tb_checkout_" + providerId);
    return value ? checkoutData(JSON.parse(value), providerId) : undefined;
  } catch {
    return undefined;
  }
}

export function saveCheckout(providerId: number, checkout: Checkout) {
  try {
    if (!Number.isSafeInteger(providerId) || providerId < 1) return false;
    const target = storage();
    if (!target) return false;
    target.setItem(
      "tb_checkout_" + providerId,
      JSON.stringify(checkoutData(checkout, providerId)),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearCheckout(providerId: number) {
  try {
    storage()?.removeItem("tb_checkout_" + providerId);
  } catch {
    // El resultado confirmado permanece en memoria aunque el navegador bloquee el almacenamiento.
  }
}

export function checkoutPending(checkout: AppState["checkout"]) {
  return Boolean(
    checkout &&
      !(checkout.status === "APPROVED" && checkout.suscripcion_activada) &&
      !["REJECTED", "EXPIRED", "CANCELLED", "CANCELED", "REVERSED"].includes(
        checkout.status || "",
      ),
  );
}

export function backendPlanId(id: string): number | undefined {
  const ids: Record<string, string | undefined> = {
    "premium-anual": process.env.NEXT_PUBLIC_PLAN_ANUAL_ID,
    "premium-semestral": process.env.NEXT_PUBLIC_PLAN_SEMESTRAL_ID,
    "premium-mensual": process.env.NEXT_PUBLIC_PLAN_MENSUAL_ID,
  };
  const value = ids[id];
  if (!value || !/^\d+$/.test(value)) return undefined;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
}
export function paymentUrl(value: string) {
  const url = new URL(value);
  const hosts = ["deuna.ec", "deunaapp.com"];
  if (
    url.username ||
    url.password ||
    !(
      url.protocol === "deuna:" ||
      (url.protocol === "https:" &&
        hosts.some(
          (host) => url.hostname === host || url.hostname.endsWith("." + host),
        ))
    )
  )
    throw Error("El enlace de pago recibido no es válido.");
  return url.href;
}
export async function requestCheckout(planId: number) {
  if (!Number.isSafeInteger(planId) || planId < 1)
    throw Error("No hay una opción de pago disponible para este plan.");
  const result = await request<{ transaction_id: string; deeplink: string }>(
    "/api/pagos/checkout",
    { method: "POST", body: JSON.stringify({ plan_id: planId }) },
  );
  return checkoutData(result);
}
export async function verifyCheckout(reference: string) {
  if (!reference) throw Error("No hay un pago seleccionado.");
  const result = await request<{
    status: string;
    mensaje: string;
    suscripcion_activada: boolean;
  }>("/api/pagos/verify", {
    method: "POST",
    body: JSON.stringify({ transaction_ref: reference }),
  });
  if (
    typeof result.status !== "string" ||
    typeof result.suscripcion_activada !== "boolean"
  )
    throw Error("El servidor no confirmó el estado del pago.");
  return result;
}
