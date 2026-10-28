import type { AppState } from "../../domain/types.ts";
import {
  button,
  field,
  heading,
  link,
  summary,
  esc,
  header,
} from "../../ui/index.ts";

export function registration(state: AppState) {
  const v = state.registration,
    e = state.errors;
  return (
    header(state, true, { showAccountLinks: false }) +
    `<main class="registration-main account-main" id="main-content" tabindex="-1">${heading("Crear cuenta Mi Negocio")}<p>Completa los datos de acceso y continúa con el registro del negocio. Los campos con * son obligatorios.</p>${summary(e)}<form id="registration-form" novalidate><fieldset><legend>Datos de la cuenta</legend><div class="fields">${field("Correo electrónico", "email", v, e, { type: "email", autocomplete: "email" })}${field("Teléfono celular", "contactPhone", v, e, { type: "tel", autocomplete: "tel-national", inputmode: "numeric", maxLength: 10, pattern: "09[0-9]{8}", help: "10 dígitos; empieza con 09." })}${field("Contraseña", "password", v, e, { type: "password", autocomplete: "new-password", help: "Entre 8 y 128 caracteres." })}${field("Confirmar contraseña", "passwordConfirmation", v, e, { type: "password", autocomplete: "new-password" })}</div></fieldset><fieldset id="consent"><legend>Términos y privacidad</legend>${[
      ["termsAccepted", "Acepto los", "Términos y Condiciones", "terminos"],
      [
        "privacyAccepted",
        "Autorizo el tratamiento de mis datos según la",
        "Política de Privacidad",
        "datos-personales",
      ],
    ]
      .map(
        ([key, text, label, path]) =>
          `<div class="checkbox-row"><input type="checkbox" id="field-${key}" name="${key}" required ${Reflect.get(v, key) ? "checked" : ""} ${e[key] ? 'aria-invalid="true"' : ""}><label for="field-${key}">${text} <a href="/${path}" target="_blank" rel="noopener noreferrer">${label}</a> <span class="required">*</span></label></div>${e[key] ? `<p class="error-text">${esc(e[key])}</p>` : ""}`,
      )
      .join(
        "",
      )}</fieldset><div class="actions"><button type="submit" class="button">Continuar Registro</button></div></form></main>`
  );
}
export function pending(state: AppState) {
  return (
    header(state, true, { showAccountLinks: false }) +
    `<main id="main-content" class="public-content account-main" tabindex="-1">${heading("Verifica tu correo")}<p>Introduce el código recibido en ${esc(state.registration.email || state.business.email)} para confirmar el registro.</p><div class="actions">${link("Ingresar código", "verificar", "button")}${link("Revisar datos del negocio", "identidad", "button secondary")}</div></main>`
  );
}
export function access(state: AppState) {
  return (
    header(state, true, { showAccountLinks: false }) +
    `<main id="main-content" class="public-content account-main" tabindex="-1">${heading("Inicia sesión", "Accede a Mi Negocio.")}${summary(state.errors)}<form id="access-form" novalidate><div><div class="fields">${field("Correo electrónico", "email", state.access, state.errors, { type: "email", full: true, autocomplete: "username" })}${field("Contraseña", "password", state.access, state.errors, { type: "password", full: true, autocomplete: "current-password" })}</div><div class="access-help">${link("¿Olvidaste tu contraseña?", "recuperar", "text-link")}</div></div><button type="submit" class="button" id="access-submit">Iniciar sesión</button></form><p class="account-footer">${link("Regístrate y crea tu negocio", "registro", "text-link")}</p></main>`
  );
}
export function recovery(state: AppState, route: string) {
  let content = "";
  if (route === "recuperar")
    content = `${heading("Recuperar contraseña")}<form id="recovery-form" novalidate>${summary(state.errors)}${field("Correo electrónico", "email", state.recovery, state.errors, { type: "email", full: true })}<div class="actions"><button type="submit" class="button" id="recovery-submit">Solicitar código</button>${link("Volver al acceso", "acceso", "text-link")}</div></form>`;
  else if (route === "recuperar-codigo")
    content = `${heading("Verificación de código")}<p>Introduce los seis dígitos enviados a ${esc(state.recovery.email)}.</p><form id="recovery-code-form" novalidate><div class="field"><label for="otp-code">Código de seis dígitos</label><input id="otp-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="otp-error"><p id="otp-error" class="error-text" hidden></p></div><div class="actions"><button type="submit" class="button" id="verify-code" disabled>Validar código</button>${button("Pegar código", "otp-paste", "secondary")}<button type="button" class="text-link" id="resend-code" data-action="recovery-resend">Reenviar código</button></div></form>`;
  else
    content = `${heading("Nueva contraseña")}${summary(state.errors)}<form id="new-password-form" novalidate><div class="fields">${field("Nueva contraseña", "password", state.newPassword, state.errors, { type: "password", full: true, autocomplete: "new-password", help: "8 caracteres, mayúscula, minúscula, número y carácter especial." })}${field("Confirmar contraseña", "passwordConfirmation", state.newPassword, state.errors, { type: "password", full: true, autocomplete: "new-password" })}</div><div class="actions"><button type="submit" class="button" id="new-password-submit">Guardar contraseña</button></div></form>`;
  return (
    header(state, true, { showAccountLinks: false }) +
    `<main id="main-content" class="public-content account-main" tabindex="-1">${content}</main>`
  );
}
export function otpDialog(email: string | undefined) {
  return `<p>Revisa tu correo ${esc(email)} e introduce el código de 6 caracteres.</p><form id="otp-form" novalidate><div class="field"><label for="otp-code">Código de verificación</label><input id="otp-code" name="code" autocomplete="one-time-code" maxlength="6" aria-describedby="otp-error"><p id="otp-error" class="error-text" hidden></p></div><div class="actions"><button type="submit" class="button" id="verify-code" disabled>Verificar y crear cuenta</button>${button("Pegar código", "otp-paste", "secondary")}</div></form><div class="actions">${button("Cancelar", "otp-cancel", "secondary")}<button type="button" class="text-link" id="resend-code" data-action="otp-resend">Reenviar código</button></div>`;
}
export function logoutDialog() {
  return `<p>Vas a cerrar la sesión de Mi Negocio.</p><div class="actions">${button("Cancelar", "dialog-close", "secondary")}${button("Cerrar sesión", "logout-confirm")}</div>`;
}
