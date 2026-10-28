import type { AppState } from "../../domain/types.ts";
import { button, heading, esc, shell } from "../../ui/index.ts";

export function notifications(state: AppState) {
  const unread = state.events.filter((event) => !event.read).length;
  return shell(
    "notificaciones",
    `${heading("Notificaciones")}<div class="actions">${button("Actualizar", "notifications-refresh", "secondary")}${button("Marcar todas como leídas", "notifications-read", "secondary", unread ? "" : "disabled")}</div>${state.events.length ? `<ul class="event-list">${state.events.map((event, index) => `<li><button type="button" class="notification-card" data-action="notification-open" data-index="${index}"><span>${esc(event.text)}</span><span>${event.read ? "Leída" : "Sin leer"}</span></button></li>`).join("")}</ul>` : "<p>No hay notificaciones cargadas. Pulsa Actualizar para consultar los avisos de tu cuenta.</p>"}`,
    state,
  );
}
