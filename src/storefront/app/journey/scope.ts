// Comparte el acceso al recorrido y la validación necesaria para avanzar entre etapas.

import * as domain from "../../domain/base.ts";
import * as journeyDomain from "../../domain/journey.ts";
import type {
  ControllerContext,
  Errors,
  PhotoKey,
} from "../../domain/types.ts";
import { findElement } from "../../ui/dom.ts";
export function createFlowScope(ctx: ControllerContext) {
  const $ = findElement,
    state = ctx.state,
    journey = () => state().journey;
  function get<T>(obj: object, path: string): T {
    let value: unknown = obj;
    for (const key of path.split("."))
      value =
        value !== null && typeof value === "object"
          ? Reflect.get(value, key)
          : undefined;
    return value as T;
  }
  const errors = (e: Errors, prefix: string) =>
    Object.fromEntries(
      Object.entries(e).map(([key, value]) => [prefix + "." + key, value]),
    );
  const current = () =>
    journey().orders.find((o) => o.id === journey().currentOrder);
  const editable = () =>
    ["Gerencia", "Marketing"].includes(journey().adminRole);
  function set(obj: object, path: string, value: unknown) {
    if (state().registrationRequested && !state().authenticated)
      state().signupPayload = undefined;
    const keys = path.split(".");
    // Los nombres del formulario no pueden modificar el prototipo de los objetos.
    if (keys.some((k) => ["__proto__", "constructor", "prototype"].includes(k)))
      return;
    const key = keys.pop();
    if (!key) return;
    const target = keys.length
      ? get<object | undefined>(obj, keys.join("."))
      : obj;
    if (target && typeof target === "object") Reflect.set(target, key, value);
  }
  function validateStep(index: number): Errors {
    if (index === 0) {
      if (journey().tax.personType === "Persona natural")
        journey().tax.legalName = journeyDomain.holderName(journey().tax);
      return {
        ...errors(
          journeyDomain.validateTax(journey().tax, journey().today),
          "tax",
        ),
        ...domain.validateBusiness(state().business),
      };
    }
    if (index === 1)
      return Object.assign(
        {},
        ...journey()
          .locals.slice(0, 1)
          .map((l, i) => {
            const e = journeyDomain.validateLocal(l);
            if (Object.keys(e).length) journey().editingLocal = i;
            return errors(
              Object.fromEntries(
                Object.entries(e).map(([key, v]) => [
                  domain.photoKeys.includes(key as PhotoKey)
                    ? "photos." + key
                    : key,
                  v,
                ]),
              ),
              "locals." + i,
            );
          }),
      );
    if (index === 2)
      return errors(journeyDomain.validateBank(journey().bank), "bank");
    return {};
  }
  function advance(to: number) {
    for (let i = 0; i < to; i++) {
      const e = validateStep(i);
      if (Object.keys(e).length) {
        journey().step = i;
        ctx.showErrors(e);
        return false;
      }
    }
    journey().step = to;
    state().errors = {};
    ctx.render();
    return true;
  }
  return {
    ctx,
    $,
    state,
    journey,
    get,
    set,
    errors,
    current,
    editable,
    validateStep,
    advance,
  };
}
export type FlowScope = ReturnType<typeof createFlowScope>;
