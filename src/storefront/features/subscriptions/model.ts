import { request } from "../../api.ts";
import type { AppState } from "../../domain/types.ts";
export async function loadSubscription() {
  const result = await request<NonNullable<AppState["serverSubscription"]>>(
    "/api/pagos/mi-suscripcion",
  );
  if (
    typeof result.estado !== "string" ||
    typeof result.plan_nombre !== "string"
  )
    throw Error("No se pudo consultar la suscripción.");
  return result;
}
export const subscriptionActive = (value: AppState["serverSubscription"]) =>
  value?.estado === "ACTIVA";
