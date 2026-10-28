import { request } from "../../api.ts";
import type { AppRuntime } from "../../app/runtime.ts";
import type { Actions } from "../../domain/types.ts";

export function createNotificationsController(ctx: AppRuntime) {
  const actions: Actions = {
    "notifications-refresh": async () => {
      try {
        const response = await request<{
          items: {
            id: number;
            title: string;
            body: string;
            is_read: boolean;
          }[];
        }>("/api/notifications");
        if (!Array.isArray(response.items))
          throw Error("El servidor no devolvió las notificaciones.");
        ctx.state().events = response.items.map((event) => ({
          id: event.id,
          text: [event.title, event.body].filter(Boolean).join(": "),
          read: event.is_read,
          target: "",
        }));
        ctx.render({ focus: false });
      } catch (error) {
        ctx.operationError(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar las notificaciones.",
        );
      }
    },
    "notification-open": async (el) => {
      const event = ctx.state().events[Number(el.dataset.index)];
      if (!event) return;
      try {
        if (event.id !== undefined)
          await request(`/api/notifications/${event.id}/read`, {
            method: "PATCH",
          });
        event.read = true;
        if (event.target) ctx.go(event.target);
        else ctx.render({ focus: false });
      } catch (error) {
        ctx.operationError(
          error instanceof Error
            ? error.message
            : "No se pudo actualizar el aviso.",
        );
      }
    },
    "notifications-read": async () => {
      try {
        await request("/api/notifications/read-all", { method: "PATCH" });
        ctx.state().events.forEach((event) => {
          event.read = true;
        });
        ctx.render({ focus: false });
      } catch (error) {
        ctx.operationError(
          error instanceof Error
            ? error.message
            : "No se pudieron actualizar los avisos.",
        );
      }
    },
  };
  return { actions, forms: {} };
}
