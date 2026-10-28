import type { AppRuntime } from "../../app/runtime.ts";
import { request } from "../../api.ts";
import type {
  Actions,
  ControllerContext,
  FormHandlers,
} from "../../domain/types.ts";
import { findElement } from "../../ui/dom.ts";
import {
  buildSignupBusiness,
  signupDocuments,
} from "../registration/service.ts";
import { signupIdentity, registrationCodeFormat, codeFormat } from "./model.ts";
import { loginBusiness, perform, sessionReady } from "./service.ts";
import { otpDialog } from "./views.ts";

export async function requestRegistration(
  ctx: ControllerContext,
  button: HTMLElement | null,
) {
  await perform(ctx, button, async () => {
    const state = ctx.state();
    signupDocuments(ctx);
    const payload = {
      usuario: {
        email: state.registration.email,
        password: state.registration.password,
        acepta_terminos: state.registration.termsAccepted,
        acepta_uso_datos: state.registration.privacyAccepted,
      },
      ...signupIdentity(state.journey.tax),
      ...(await buildSignupBusiness(state)),
    };
    await request(
      "/api/auth/request-verification" +
        (state.registrationRequested ? "?resend=true" : ""),
      {
        method: "POST",
        body: JSON.stringify({ user_data: payload }),
      },
    );
    state.signupPayload = payload;
    state.registrationRequested = true;
    state.otpReadyAt = Date.now() + 60000;
    ctx.go("verificar");
  });
}

export function createOtpController(ctx: AppRuntime) {
  const { state, go, route } = ctx;
  function otpError(text: string) {
    const box = findElement("otp-error");
    if (box) {
      box.textContent = text;
      box.hidden = false;
    }
    findElement("otp-code")?.setAttribute("aria-invalid", "true");
  }
  function otpReady() {
    const seconds = Math.max(
      0,
      Math.ceil(
        ((route().page === "recuperar-codigo"
          ? state().recovery.readyAt
          : state().otpReadyAt) -
          Date.now()) /
          1000,
      ),
    );
    const button = findElement<HTMLButtonElement>("resend-code");
    if (button) {
      button.disabled = seconds > 0;
      button.textContent = seconds
        ? "Reenviar en " + seconds + " s"
        : "Reenviar código";
    }
  }
  function openOTP() {
    ctx.openDialog(
      "Verificar correo electrónico",
      otpDialog(state().registration.email),
      { onClose: () => go("correo-pendiente"), focus: "#otp-code" },
    );
    otpReady();
    ctx.startOtpTimer(otpReady);
  }
  const forms: FormHandlers = {
    "otp-form": async (form, button) => {
      const code = String(new FormData(form).get("code") || "")
        .trim()
        .toLowerCase();
      if (!registrationCodeFormat(code)) {
        otpError("Introduce los 6 caracteres del correo.");
        return;
      }
      if (!state().signupPayload) {
        ctx.closeDialog(false);
        go("identidad");
        return;
      }
      await perform(
        ctx,
        button,
        async () => {
          const body = new FormData();
          body.set("email", state().registration.email || "");
          body.set("code", code);
          body.set("signup_payload", JSON.stringify(state().signupPayload));
          for (const [key, file] of signupDocuments(ctx))
            body.append(key, file, file.name);
          const created = await request<{
            usuario?: { id?: number };
            proveedor?: { id?: number };
          }>("/api/auth/verify-and-register", { method: "POST", body });
          if (!created.usuario?.id || !created.proveedor?.id)
            throw Error("El servidor no confirmó la creación del negocio.");
          const email = state().registration.email || "",
            password = state().registration.password || "";
          state().signupPayload = undefined;
          state().registration.password = "";
          state().registration.passwordConfirmation = "";
          ctx.closeDialog(false);
          try {
            const user = await loginBusiness(email, password);
            state().currentUser = user;
            state().authenticated = true;
            state().emailVerified = true;
            state().account = { email, password: "" };
            state().registrationRequested = false;
            state().journey.submitted = structuredClone({
              business: state().business,
              tax: state().journey.tax,
              locals: state().journey.locals,
              bank: state().journey.bank,
              extraBanks: state().journey.extraBanks,
            });
            sessionReady();
            go("solicitud");
          } catch (error) {
            go("acceso");
            ctx.toast(
              "La cuenta se creó. Inicia sesión para consultar su estado.",
            );
          }
        },
        otpError,
      );
    },
  };
  const actions: Actions = {
    "otp-paste": async () => {
      try {
        const code = (await navigator.clipboard.readText()).trim();
        const valid =
          route().page === "recuperar-codigo"
            ? codeFormat(code)
            : registrationCodeFormat(code);
        if (!valid) {
          otpError("El portapapeles no contiene un código válido.");
          return;
        }
        const input = findElement<HTMLInputElement>("otp-code");
        if (input) input.value = code;
        const button = findElement<HTMLButtonElement>("verify-code");
        if (button) button.disabled = false;
      } catch {
        otpError("Escribe el código manualmente.");
      }
    },
    "otp-resend": async (button) => {
      if (Date.now() < state().otpReadyAt) return;
      await perform(
        ctx,
        button,
        async () => {
          await request("/api/auth/resend-verification", {
            method: "POST",
            body: JSON.stringify({ email: state().registration.email }),
          });
          state().otpReadyAt = Date.now() + 60000;
          otpReady();
          ctx.toast("Se solicitó un nuevo código. Revisa tu correo.");
        },
        otpError,
      );
    },
  };
  return { forms, actions, openOTP, otpReady, otpError };
}
export type OtpController = ReturnType<typeof createOtpController>;
