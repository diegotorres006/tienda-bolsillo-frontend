import type { AppRuntime } from "./runtime.ts";
export function createSharedActions(ctx: AppRuntime) {
  return {
    "go-back": () => ctx.back(),
    "dialog-close": () => ctx.closeDialog(true),
    "otp-cancel": () => ctx.closeDialog(true),
  };
}
