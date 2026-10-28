import type { FlowScope } from "../../app/journey/scope.ts";
import type { Actions, FormHandlers } from "../../domain/types.ts";
import { validateBank } from "../banking/model.ts";
import { requestRegistration } from "../account/otp-controller.ts";
import { perform } from "../account/service.ts";
import { openLocationMap } from "../locations/map.ts";
import {
  submitIdentityUpdate,
  registerAdditionalBank,
  loadRegistrationStatus,
  loadLocationCatalog,
} from "./service.ts";

export function createRegistrationController(scope: FlowScope) {
  const { ctx, state, journey, set, errors, validateStep, advance } = scope;
  const actions: Actions = {
    "flow-edit-locals": () => {
      journey().step = 1;
      ctx.go("identidad");
      void loadLocationCatalog(journey().locals[journey().editingLocal], ctx);
    },
    "flow-step": (el) => {
      const step = Number(el.dataset.step);
      if (step >= 0 && step <= 3) advance(step);
      if (journey().step === 1)
        void loadLocationCatalog(journey().locals[journey().editingLocal], ctx);
    },
    "flow-location-refresh": async () => {
      await loadLocationCatalog(
        journey().locals[journey().editingLocal],
        ctx,
        true,
      );
    },
    "flow-file-remove": (el) => {
      const path = el.dataset.path;
      if (!path) return;
      if (ctx.previews[path]) URL.revokeObjectURL(ctx.previews[path]);
      delete ctx.previews[path];
      delete ctx.localFiles[path];
      set(journey(), path, null);
      ctx.render({ focus: false });
    },
    "flow-local-select": (el) => {
      const index = Number(el.dataset.index);
      if (journey().locals[index]) {
        journey().editingLocal = index;
        void loadLocationCatalog(journey().locals[index], ctx);
      }
      ctx.render({ focus: false });
    },
    "flow-local-add": () =>
      ctx.notice(
        "Registro de sucursales",
        "Contacta con Tienda Bolsillo para registrar una sucursal y su documentación.",
      ),
    "flow-map": (el) => {
      const index = Number(el.dataset.index),
        local = journey().locals[index];
      if (!local) return;
      openLocationMap(ctx, local.point, (point) => {
        local.point = point;
        if (state().registrationRequested) state().signupPayload = undefined;
        delete state().errors[`locals.${index}.point`];
        ctx.render({ focus: false });
      });
    },
    "flow-registration-refresh": async (button) => {
      await perform(ctx, button, async () => {
        await loadRegistrationStatus(ctx);
        ctx.render({ focus: false });
      });
    },
  };
  const forms: FormHandlers = {
    "flow-tax-form": () => {
      const e = validateStep(0);
      if (Object.keys(e).length) ctx.showErrors(e);
      else {
        advance(1);
        void loadLocationCatalog(journey().locals[journey().editingLocal], ctx);
      }
      return true;
    },
    "flow-local-form": () => {
      const e = validateStep(1);
      if (Object.keys(e).length) ctx.showErrors(e);
      else advance(2);
      return true;
    },
    "flow-bank-form": () => {
      const e = validateStep(2);
      if (Object.keys(e).length) ctx.showErrors(e);
      else advance(3);
      return true;
    },
    "flow-extra-bank-form": async (_form, button) => {
      if (!state().authenticated) {
        ctx.notice(
          "Inicia sesión",
          "Completa primero el registro de tu cuenta.",
        );
        return true;
      }
      const bank = journey().bankEditor;
      if (!bank) return true;
      const e = validateBank(bank);
      if (Object.keys(e).length) {
        ctx.showErrors(errors(e, "bankEditor"));
        return true;
      }
      await perform(ctx, button, async () => {
        await registerAdditionalBank(ctx, bank);
        journey().extraBanks.push(structuredClone(bank));
        journey().bankEditor = null;
        ctx.go("cuentas-bancarias");
        ctx.toast("Cuenta enviada a verificación.");
      });
      return true;
    },
    "flow-review-form": async (_form, button) => {
      for (let i = 0; i < 3; i++) {
        const e = validateStep(i);
        if (Object.keys(e).length) {
          journey().step = i;
          ctx.showErrors(e);
          return true;
        }
      }
      if (!state().authenticated) await requestRegistration(ctx, button);
      else
        await perform(ctx, button, async () => {
          await submitIdentityUpdate(ctx);
          await loadRegistrationStatus(ctx);
          ctx.go("solicitud");
        });
      return true;
    },
  };
  return { actions, forms };
}
