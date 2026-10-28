import { request, ApiError, clearSession } from "../api.ts";
import type { AppRuntime } from "./runtime.ts";
import {
  loadRegistrationStatus,
  loadStores,
  ensureCatalogs,
} from "../features/registration/service.ts";
import { loadSubscription } from "../features/subscriptions/model.ts";
import { emptyIdentity } from "../features/identity/model.ts";
import { institutionType } from "../features/banking/institutions.ts";

export async function refreshBusiness(ctx: AppRuntime) {
  const state = ctx.state();
  if (!state.currentUser) return;
  const session = state.currentUser;
  try {
    const profile = await request<Record<string, unknown>>("/api/providers/", {
      signal: ctx.signal,
    });
    if (ctx.signal?.aborted || state.currentUser !== session) return;
    const text = (key: string) =>
      typeof profile[key] === "string" ? (profile[key] as string) : "";
    state.currentUser.providerState = text("estado");
    state.business.businessName = text("nombre_comercial");
    state.business.activityIds = Array.isArray(profile.categoria_ids)
      ? profile.categoria_ids.map(String)
      : [];
    if (!state.journey.submitted && !state.journey.tax.ruc) {
      const natural = text("tipo_persona") === "N",
        tax = emptyIdentity();
      Object.assign(tax, {
        personType: text("tipo_persona")
          ? natural
            ? "Persona natural"
            : "Persona jurídica"
          : "",
        ruc: text("ruc"),
        legalName: text("razon_social"),
        activityStart: text("fecha_inicio_actividad_comercial"),
        representativeFirstName: text("primer_nombre_representante"),
        representativeSecondName: text("segundo_nombre_representante"),
        representativeLastName: text("apellido_paterno_representante"),
        representativeMaternalName: text("apellido_materno_representante"),
        representativeId: text("cedula"),
        representativeBirthDate: text("fecha_nacimiento_representante"),
        representativeGender:
          text("sexo_representante") === "M"
            ? "Masculino"
            : text("sexo_representante") === "F"
              ? "Femenino"
              : "",
      });
      if (natural)
        Object.assign(tax, {
          firstName: tax.representativeFirstName,
          secondName: tax.representativeSecondName,
          lastName: tax.representativeLastName,
          maternalName: tax.representativeMaternalName,
          birthDate: tax.representativeBirthDate,
          gender: tax.representativeGender,
        });
      state.journey.tax = tax;
    }
    const results = await Promise.allSettled([
      loadRegistrationStatus(ctx),
      loadSubscription().then((value) => {
        state.serverSubscription = value;
      }),
      loadStores(ctx),
      request<
        {
          id: number;
          numero_cuenta: string;
          tipo_cuenta: string;
          nombre_titular: string;
          ci_ruc: string;
          email?: string;
          banco?: { nombre_banco: string };
        }[]
      >(`/api/cuentas/proveedor/${session.providerId}`).then((accounts) => {
        if (!Array.isArray(accounts))
          throw Error("No se pudieron consultar las cuentas bancarias.");
        if (!state.journey.bank.accountNumber && accounts[0]) {
          const map = (bank: (typeof accounts)[number]) => ({
            bank: bank.banco?.nombre_banco || "",
            institutionType: institutionType(bank.banco?.nombre_banco),
            accountType:
              bank.tipo_cuenta === "CORRIENTE" ? "Corriente" : "Ahorro",
            accountNumber: bank.numero_cuenta,
            holderName: bank.nombre_titular,
            holderId: bank.ci_ruc,
            bankEmail: bank.email || "",
          });
          state.journey.bank = map(accounts[0]);
          state.journey.extraBanks = accounts.slice(1).map(map);
        }
      }),
    ]);
    if (ctx.signal?.aborted) return;
    const failed = results.find(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    );
    if (failed)
      ctx.toast(
        failed.reason instanceof Error
          ? failed.reason.message
          : "No se pudieron cargar todos los datos de tu cuenta.",
      );
    ctx.render({ focus: false });
  } catch (error) {
    if (ctx.signal?.aborted) return;
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      clearSession();
      ctx.reset();
      ctx.go("acceso");
    }
    ctx.toast(
      error instanceof Error
        ? error.message
        : "No se pudo actualizar la cuenta.",
    );
  }
}

export function loadPublicCatalogs(ctx: AppRuntime) {
  return ensureCatalogs()
    .then(() => {
      if (!ctx.signal?.aborted) ctx.render({ focus: false });
    })
    .catch((error) => {
      if (!ctx.signal?.aborted)
        ctx.toast(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar los catálogos.",
        );
    });
}
