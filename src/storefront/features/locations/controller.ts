import type { AppRuntime } from "../../app/runtime.ts";
import type { Actions } from "../../domain/types.ts";
import { openLocationMap } from "./map.ts";
export function createLocationController(ctx: AppRuntime) {
  const actions: Actions = {
    map: () =>
      openLocationMap(ctx, ctx.state().location?.point || null, (point) => {
        ctx.state().location = {
          key: `${point.lat},${point.lng}`,
          label: `Latitud ${point.lat.toFixed(6)}, longitud ${point.lng.toFixed(6)}`,
          point,
        };
        ctx.render({ focus: false });
        ctx.toast("Ubicación aplicada en esta sesión.");
      }),
  };
  return { actions, forms: {} };
}
