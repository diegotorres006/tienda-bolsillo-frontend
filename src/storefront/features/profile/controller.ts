import type { AppRuntime } from "../../app/runtime.ts";
import type { FormHandlers } from "../../domain/types.ts";
import { request } from "../../api.ts";
import { perform } from "../account/service.ts";
export function createProfileController(ctx: AppRuntime) {
  const forms: FormHandlers = {
    "profile-form": async (form, button) => {
      const name = String(new FormData(form).get("businessName") || "").trim();
      if (name.length < 2 || name.length > 255) {
        ctx.showErrors({ businessName: "Usa entre 2 y 255 caracteres." });
        return;
      }
      const id = ctx.state().currentUser?.providerId;
      if (!id) {
        ctx.go("acceso");
        return;
      }
      await perform(ctx, button, async () => {
        const result = await request<{ nombre_comercial: string }>(
          `/api/providers/${id}`,
          { method: "PUT", body: JSON.stringify({ nombre_comercial: name }) },
        );
        if (typeof result.nombre_comercial !== "string")
          throw Error("El servidor no confirmó el cambio.");
        ctx.state().business.businessName = result.nombre_comercial;
        ctx.state().currentUser!.businessName = result.nombre_comercial;
        ctx.go("perfil");
        ctx.toast("Perfil actualizado.");
      });
    },
  };
  return { forms, actions: {} };
}
