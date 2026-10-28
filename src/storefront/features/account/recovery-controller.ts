import type { AppRuntime } from "../../app/runtime.ts";
import { clearSession, request } from "../../api.ts";
import type { Actions, FormHandlers } from "../../domain/types.ts";
import { formValues } from "../../ui/dom.ts";
import {
  validEmail,
  validateNewPassword,
  codeFormat,
} from "../../domain/base.ts";
import { perform } from "./service.ts";
import type { OtpController } from "./otp-controller.ts";

export function createRecoveryController(
  ctx: AppRuntime,
  otp: Pick<OtpController, "otpError" | "otpReady">,
) {
  const { state, go } = ctx;
  async function send(button: HTMLElement | null) {
    await perform(ctx, button, async () => {
      await request("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: state().recovery.email }),
      });
      state().recovery.requested = true;
      state().recovery.verified = false;
      state().recovery.readyAt = Date.now() + 60000;
      go("recuperar-codigo");
      otp.otpReady();
    });
  }
  const forms: FormHandlers = {
    "recovery-form": async (form, button) => {
      const email = String(new FormData(form).get("email") || "").trim();
      state().recovery.email = email;
      if (!validEmail(email)) {
        ctx.showErrors({ email: "Introduce un correo válido." });
        return;
      }
      await send(button);
    },
    "recovery-code-form": async (form, button) => {
      const code = String(new FormData(form).get("code") || "").trim();
      if (!codeFormat(code)) {
        otp.otpError("Introduce los seis dígitos.");
        return;
      }
      await perform(
        ctx,
        button,
        async () => {
          const result = await request<{ valid: boolean }>(
            "/api/auth/verify-reset-code",
            {
              method: "POST",
              body: JSON.stringify({ email: state().recovery.email, code }),
            },
          );
          if (result.valid !== true) throw Error("El código no es válido.");
          state().recovery.code = code;
          state().recovery.verified = true;
          go("nueva-contrasena");
        },
        otp.otpError,
      );
    },
    "new-password-form": async (form, button) => {
      const values = formValues(form),
        errors = validateNewPassword(values);
      if (Object.keys(errors).length) {
        ctx.showErrors(errors);
        return;
      }
      if (!state().recovery.verified || !state().recovery.code) {
        go("recuperar");
        return;
      }
      await perform(ctx, button, async () => {
        await request("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({
            email: state().recovery.email,
            code: state().recovery.code,
            new_password: values.password,
          }),
        });
        clearSession();
        state().authenticated = false;
        state().currentUser = undefined;
        state().newPassword = {};
        state().access = { email: state().recovery.email, password: "" };
        state().recovery = {
          email: "",
          requested: false,
          verified: false,
          readyAt: 0,
        };
        go("acceso");
        ctx.toast("Contraseña actualizada. Inicia sesión.");
      });
    },
  };
  const actions: Actions = {
    "recovery-resend": async (button) => {
      if (Date.now() >= state().recovery.readyAt) await send(button);
    },
  };
  return { forms, actions };
}
