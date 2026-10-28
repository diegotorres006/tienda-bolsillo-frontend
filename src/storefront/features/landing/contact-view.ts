// Presenta el contacto público y conserva sus campos al volver a dibujar la portada.

import type { AppState } from "../../domain/types.ts";
import { esc } from "../../ui/escape.ts";
import { icon } from "../../ui/icons.ts";

export function contactView(draft: AppState["publicContactDraft"]) {
  const fields = [
    ["interest", "Asunto", "text", "off", 150],
    ["businessName", "Mi Negocio", "text", "organization", 120],
    ["fullName", "Nombre y Apellido", "text", "name", 120],
    ["email", "Correo electrónico", "email", "email", 254],
    ["phone", "Celular", "tel", "tel", 24],
  ] as const;
  return `<section class="home-container public-contact-panel" id="contacto" aria-labelledby="web-contact-title"><div class="public-contact">
    <div class="contact-intro"><h2 id="web-contact-title" tabindex="-1">Contáctanos</h2><p>Cuéntanos sobre tu negocio y qué necesitas.</p><a class="contact-whatsapp" href="https://wa.me/593999637167" target="_blank" rel="noopener noreferrer">${icon("message")}Escribir por WhatsApp</a></div>
    <form id="public-contact-form" novalidate aria-describedby="public-contact-help">
      <div class="contact-fields">${fields.map(([name, label, type, autocomplete, limit]) => `<div class="field"><label for="contact-${name}">${label} <span class="required" aria-hidden="true">*</span></label><input id="contact-${name}" name="${name}" type="${type}" value="${esc(draft[name])}" autocomplete="${autocomplete}" maxlength="${limit}" aria-describedby="contact-${name}-error" required><p id="contact-${name}-error" class="error-text" hidden></p></div>`).join("")}</div>
      <p class="help" id="public-contact-help">Todos los campos son obligatorios. Prepara el mensaje y ábrelo en tu correo para revisarlo y enviarlo.</p>
      <button type="submit" class="button">Enviar mensaje</button>
      <div class="public-contact-result" id="public-contact-result" role="status" hidden><p>Mensaje preparado. Envíalo desde tu aplicación de correo.</p><a id="public-contact-email">Abrir mi correo</a></div>
    </form>
  </div></section>`;
}
