import type { AppRuntime } from "../../app/runtime.ts";
import {
  ApiError,
  clearSession,
  getRefreshToken,
  getToken,
  request,
} from "../../api.ts";
import * as domain from "../../domain/base.ts";
import type {
  AccountForm,
  Actions,
  Errors,
  FormHandlers,
} from "../../domain/types.ts";
import { findElement, formField, formValues } from "../../ui/dom.ts";
import { createOtpController } from "./otp-controller.ts";
import { createRecoveryController } from "./recovery-controller.ts";
import {
  loginBusiness,
  perform,
  sessionReady,
  type ProviderProfile,
} from "./service.ts";
import { logoutDialog } from "./views.ts";
import { restoreCheckout } from "../payments/model.ts";

export async function restoreBusinessSession(ctx: AppRuntime) {
  if (!getToken()) return;
  try {
    const [identity, provider] = await Promise.all([
      request<{ subject: string; email: string }>("/api/auth/decode-token", {
        signal: ctx.signal,
      }),
      request<ProviderProfile>("/api/providers/", { signal: ctx.signal }),
    ]);
    if (ctx.signal?.aborted) return;
    const userId = Number(identity.subject);
    if (
      !Number.isInteger(userId) ||
      userId < 1 ||
      !Number.isInteger(provider.id) ||
      provider.id < 1 ||
      !identity.email
    )
      throw new ApiError("La sesión recibida no es válida.", 401);
    ctx.state().currentUser = {
      userId,
      providerId: provider.id,
      email: identity.email,
      businessName: provider.nombre_comercial || "",
      providerState: provider.estado,
    };
    ctx.state().business = {
      ...ctx.state().business,
      email: identity.email,
      businessName: provider.nombre_comercial || "",
    };
    ctx.state().account = { email: identity.email, password: "" };
    ctx.state().authenticated = true;
    ctx.state().emailVerified = true;
    ctx.state().registrationAccepted = true;
    ctx.state().checkout = restoreCheckout(provider.id);
    sessionReady();
  } catch (error) {
    if (ctx.signal?.aborted) return;
    ctx.state().authenticated = false;
    ctx.state().currentUser = undefined;
    if (error instanceof ApiError && [401, 403].includes(error.status))
      clearSession();
    else
      ctx.toast(
        error instanceof Error
          ? error.message
          : "No se pudo recuperar la sesión.",
      );
  }
}

export function createAccountController(ctx: AppRuntime) {
  const { state, go, showErrors, toast, openDialog, closeDialog } = ctx;
  const otp = createOtpController(ctx);
  const recovery = createRecoveryController(ctx, otp);
  const forms: FormHandlers = {
    "registration-form": async (form) => {
      const values: AccountForm = { ...formValues(form) };
      values.termsAccepted = formField<HTMLInputElement>(
        form,
        "termsAccepted",
      ).checked;
      values.privacyAccepted = formField<HTMLInputElement>(
        form,
        "privacyAccepted",
      ).checked;
      state().registration = { ...state().registration, ...values };
      const errors = domain.validateAccount(values);
      if (Object.keys(errors).length) {
        showErrors(errors);
        return;
      }
      const {
        password: _password,
        passwordConfirmation: _confirmation,
        ...business
      } = values;
      state().business = { ...state().business, ...business };
      state().account = { email: values.email || "", password: "" };
      state().authenticated = false;
      state().emailVerified = false;
      state().registrationAccepted = true;
      state().signupPayload = undefined;
      state().errors = {};
      go("identidad");
    },
    ...otp.forms,
    "access-form": async (form, button) => {
      const values = formValues(form);
      state().access = values;
      const errors: Errors = {};
      if (!domain.validEmail(values.email))
        errors.email = "Introduce un correo válido.";
      if (!values.password) errors.password = "Introduce la contraseña.";
      if (Object.keys(errors).length) {
        showErrors(errors);
        return;
      }
      await perform(ctx, button, async () => {
        const user = await loginBusiness(values.email.trim(), values.password);
        ctx.reset();
        state().currentUser = user;
        state().checkout = restoreCheckout(user.providerId);
        state().account = { email: user.email, password: "" };
        state().access = { email: user.email, password: "" };
        state().business = {
          ...state().business,
          email: user.email,
          businessName: user.businessName,
        };
        state().authenticated = true;
        state().emailVerified = true;
        state().registrationAccepted = true;
        state().registration.password = "";
        state().registration.passwordConfirmation = "";
        sessionReady();
        go("inicio");
      });
    },
    ...recovery.forms,
  };
  const actions: Actions = {
    password: (el) => {
      const input = findElement<HTMLInputElement>(el.dataset.for || "");
      if (!input) return;
      const visible = input.type === "password";
      input.type = visible ? "text" : "password";
      el.setAttribute("aria-pressed", String(visible));
      el.setAttribute(
        "aria-label",
        (visible ? "Ocultar" : "Mostrar") +
          " " +
          (input.name === "passwordConfirmation"
            ? "confirmación de contraseña"
            : "contraseña"),
      );
    },
    logout: () => openDialog("Cerrar sesión", logoutDialog()),
    "logout-confirm": async (button) => {
      closeDialog(false);
      await perform(ctx, button, async () => {
        try {
          const refreshToken = getRefreshToken();
          if (refreshToken)
            await request("/api/auth/logout", {
              method: "POST",
              body: JSON.stringify({ refresh_token: refreshToken }),
            });
        } finally {
          clearSession();
          ctx.reset();
          state().authenticated = false;
          state().currentUser = undefined;
          state().account.password = "";
          state().access = { email: state().account.email, password: "" };
          state().registration.password = "";
          state().registration.passwordConfirmation = "";
          state().recovery = {
            email: "",
            requested: false,
            verified: false,
            readyAt: 0,
          };
          state().newPassword = {};
          go("acceso");
        }
      });
      toast("Sesión cerrada.");
    },
    ...recovery.actions,
    ...otp.actions,
  };
  return { forms, actions, openOTP: otp.openOTP, otpReady: otp.otpReady };
}
