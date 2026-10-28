import { createControllers } from "./controllers.ts";
import { bindEvents } from "./events/index.ts";
import { createRuntime } from "./runtime.ts";
import { restoreBusinessSession } from "../features/account/controller.ts";
import { loadPublicCatalogs, refreshBusiness } from "./session.ts";
import { getToken } from "../api.ts";

export function mountStorefront() {
  const lifecycle = new window.AbortController();
  const runtime = createRuntime(lifecycle.signal);
  const { flow, account, actions, forms } = createControllers(runtime);
  runtime.connect({
    before: flow.before,
    openOTP: account.openOTP,
    otpReady: account.otpReady,
  });
  bindEvents(runtime, flow, actions, forms, lifecycle.signal);
  window.addEventListener(
    "business-session-ready",
    () => {
      void refreshBusiness(runtime);
    },
    { signal: lifecycle.signal },
  );
  const start = () => {
    if (lifecycle.signal.aborted) return;
    runtime.render();
    void loadPublicCatalogs(runtime);
  };
  if (getToken()) void restoreBusinessSession(runtime).then(start);
  else start();
  return () => {
    lifecycle.abort();
    runtime.dispose();
  };
}
