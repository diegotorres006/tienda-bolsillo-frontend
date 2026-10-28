import assert from "node:assert/strict";
import test from "node:test";
import type { TestContext } from "node:test";
import { JSDOM } from "jsdom";
import { createInitialState } from "../../src/storefront/app/state.ts";
import {
  backendPlanId,
  checkoutPending,
  paymentUrl,
  requestCheckout,
  restoreCheckout,
} from "../../src/storefront/features/payments/model.ts";
import { createPaymentsController } from "../../src/storefront/features/payments/controller.ts";
import { checkout } from "../../src/storefront/features/payments/views.ts";
import { subscriptions } from "../../src/storefront/features/subscriptions/views.ts";
import { createProfileController } from "../../src/storefront/features/profile/controller.ts";
import { profile } from "../../src/storefront/features/profile/views.ts";
import { home } from "../../src/storefront/features/dashboard/views.ts";
import type { FlowScope } from "../../src/storefront/app/journey/scope.ts";
import type { AppRuntime } from "../../src/storefront/app/runtime.ts";

function session(t: TestContext) {
  const dom = new JSDOM(
    '<form id="profile-form"><input name="businessName" value="Nombre solicitado"></form>',
    { url: "https://shop.test/" },
  );
  for (const name of ["window", "document", "FormData"]) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value: dom.window[name],
    });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
  dom.window.sessionStorage.setItem("tb_business_token", "test-token");
  t.after(() => dom.window.close());
  const state = createInitialState();
  state.business.businessName = "Nombre guardado";
  state.currentUser = {
    userId: 7,
    providerId: 21,
    email: "business@example.com",
    businessName: "Nombre guardado",
    providerState: "ACTIVO",
  };
  state.emailVerified = true;
  state.authenticated = true;
  state.verification.status = "approved";
  const errors: string[] = [];
  const routes: string[] = [];
  const ctx = {
    state: () => state,
    go: (route: string) => {
      routes.push(route);
    },
    render: () => {},
    notice: (_title: string, message: string) => {
      errors.push(message);
    },
    operationError: (message: string) => {
      errors.push(message);
    },
    showErrors: (value: Record<string, string>) => {
      errors.push(...Object.values(value));
    },
    toast: () => {},
    simulate: () => {
      throw Error("No se permiten simulaciones");
    },
  } as unknown as AppRuntime;
  const scope = { ctx, state: () => state } as FlowScope;
  return { state, ctx, scope, errors, routes, dom };
}

function response(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("plan identifiers require explicit positive integer configuration", (t) => {
  const original = process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
  t.after(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
    else process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = original;
  });
  for (const value of ["", "0", "-1", "1.5", "1e2", "9007199254740992"]) {
    process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = value;
    assert.equal(backendPlanId("premium-anual"), undefined);
  }
  process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = "17";
  assert.equal(backendPlanId("premium-anual"), 17);
  assert.equal(backendPlanId("unknown"), undefined);
});

test("payment links reject executable URLs and deceptive Deuna hosts", () => {
  for (const value of [
    "javascript:alert(1)",
    "http://deuna.ec/pay",
    "https://deuna.ec.evil.test/pay",
    "https://user:pass@deuna.ec/pay",
    "//deuna.ec/pay",
  ])
    assert.throws(() => paymentUrl(value));
  assert.equal(
    paymentUrl("https://pagos.deunaapp.com/pay/17"),
    "https://pagos.deunaapp.com/pay/17",
  );
  assert.equal(paymentUrl("deuna://pay/17"), "deuna://pay/17");
});

test("checkout sends the configured plan and requires a safe payment response", async (t) => {
  session(t);
  const calls: [string, RequestInit][] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      calls.push([url, options]);
      return response({
        transaction_id: "SUB-21-A1B2C3D4",
        deeplink: "https://pagos.deunaapp.com/pay/17",
      });
    },
  );
  const result = await requestCheckout(17);
  assert.equal(calls.length, 1);
  assert.match(calls[0][0], /\/api\/pagos\/checkout$/);
  assert.equal(calls[0][1].method, "POST");
  assert.deepEqual(JSON.parse(String(calls[0][1].body)), { plan_id: 17 });
  assert.equal(
    new Headers(calls[0][1].headers).get("Authorization"),
    "Bearer test-token",
  );
  assert.equal(result.transaction_id, "SUB-21-A1B2C3D4");
});

test("a pending payment survives reload, resumes without another charge and clears after server confirmation", async (t) => {
  const page = session(t);
  const original = process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
  process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = "17";
  t.after(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
    else process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = original;
  });
  let checkouts = 0;
  const calls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    calls.push(url);
    if (url.endsWith("/checkout")) {
      checkouts++;
      return response({
        transaction_id: `SUB-21-${String(checkouts).padStart(8, "0")}`,
        deeplink: "https://pagos.deunaapp.com/pay/17",
      });
    }
    if (url.endsWith("/verify")) {
      assert.deepEqual(JSON.parse(String(options.body)), {
        transaction_ref: "SUB-21-00000001",
      });
      return response({
        status: "APPROVED",
        mensaje: "Plan activado.",
        suscripcion_activada: true,
      });
    }
    assert.match(url, /\/mi-suscripcion$/);
    return response({ plan_nombre: "Premium Anual", estado: "ACTIVA" });
  });
  const controller = createPaymentsController(page.scope);
  const button = page.dom.window.document.createElement("button");
  button.dataset.plan = "premium-anual";
  await controller.actions["flow-plan"](button);
  const reference = page.state.checkout!.transaction_id;
  page.state.checkout = undefined;
  page.state.checkout = restoreCheckout(page.state.currentUser!.providerId);
  assert.equal(page.state.checkout?.transaction_id, reference);
  assert.equal(checkoutPending(page.state.checkout), true);
  const markup = new page.dom.window.DOMParser().parseFromString(
    subscriptions(page.state),
    "text/html",
  );
  assert.equal(markup.querySelector('a[href="#pago"]')?.textContent, "Retomar pago pendiente");
  assert.equal(markup.querySelectorAll('[data-action="flow-plan"]:not([disabled])').length, 0);
  await controller.actions["flow-plan"](button);
  assert.equal(checkouts, 1);
  assert.deepEqual(page.routes, ["pago", "pago"]);
  await controller.actions["flow-payment-verify"](button);
  assert.equal(page.state.serverSubscription?.estado, "ACTIVA");
  assert.equal(restoreCheckout(21), undefined);
  assert.equal(checkoutPending(page.state.checkout), false);
  assert.doesNotMatch(checkout(page.state, {}), /Ir al pago/);
  await controller.actions["flow-plan"](button);
  assert.equal(checkouts, 2);
  assert.equal(calls.filter((url) => url.endsWith("/verify")).length, 1);
});

test("stored checkout rejects malformed data and another provider, and never restores local approval", (t) => {
  const page = session(t);
  const storage = page.dom.window.sessionStorage;
  const payment = {
    transaction_id: "SUB-21-A1B2C3D4",
    deeplink: "https://pagos.deunaapp.com/pay/17",
  };
  for (const value of [
    "invalid json", "null", "[]", "{}",
    JSON.stringify({ ...payment, transaction_id: 21 }),
    JSON.stringify({ ...payment, transaction_id: "SUB-22-A1B2C3D4" }),
    JSON.stringify({ ...payment, transaction_id: "SUB-21-" + "A".repeat(1000) }),
    JSON.stringify({ ...payment, deeplink: "javascript:alert(1)" }),
    JSON.stringify({ ...payment, deeplink: "https://deuna.ec.evil.test/pay" }),
  ]) {
    storage.setItem("tb_checkout_21", value);
    assert.equal(restoreCheckout(21), undefined);
  }
  storage.setItem("tb_checkout_21", JSON.stringify({
    ...payment,
    status: "APPROVED",
    suscripcion_activada: true,
    mensaje: "Pago confirmado por el almacenamiento",
  }));
  assert.deepEqual(restoreCheckout(21), payment);
  assert.equal(restoreCheckout(22), undefined);
  storage.setItem("tb_checkout_22", JSON.stringify(payment));
  assert.equal(restoreCheckout(22), undefined);
  for (const id of [0, -1, 1.5, NaN, Number.MAX_SAFE_INTEGER + 1])
    assert.equal(restoreCheckout(id), undefined);
  page.state.checkout = restoreCheckout(21);
  assert.doesNotMatch(checkout(page.state, {}), /Pago confirmado|suscripción está activa/);
});

test("blocked checkout storage keeps the reference in memory and warns before leaving the payment", async (t) => {
  const page = session(t);
  const original = process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
  process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = "17";
  t.after(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
    else process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = original;
  });
  t.mock.method(page.dom.window.Storage.prototype, "setItem", () => {
    throw Error("Storage blocked");
  });
  const notices: string[] = [];
  t.mock.method(page.ctx, "toast", (message: string) => { notices.push(message); });
  t.mock.method(globalThis, "fetch", async () => response({
    transaction_id: "SUB-21-A1B2C3D4",
    deeplink: "https://pagos.deunaapp.com/pay/17",
  }));
  const button = page.dom.window.document.createElement("button");
  button.dataset.plan = "premium-anual";
  await createPaymentsController(page.scope).actions["flow-plan"](button);
  assert.equal(page.state.checkout?.transaction_id, "SUB-21-A1B2C3D4");
  assert.deepEqual(page.routes, ["pago"]);
  assert.deepEqual(page.errors, []);
  assert.match(notices.join(" "), /Mantén esta página abierta/);
  t.mock.method(page.dom.window.Storage.prototype, "getItem", () => {
    throw Error("Storage blocked");
  });
  assert.equal(restoreCheckout(21), undefined);
});

test("unconfigured plans and removed actions cannot create local subscriptions", async (t) => {
  const page = session(t);
  const original = process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
  delete process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
  t.after(() => {
    if (original !== undefined)
      process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = original;
  });
  t.mock.method(globalThis, "fetch", () => {
    throw Error("No HTTP request expected");
  });
  const controller = createPaymentsController(page.scope);
  const before = JSON.stringify(page.state.journey);
  const button = page.dom.window.document.createElement("button");
  button.dataset.plan = "premium-anual";
  await controller.actions["flow-plan"](button);
  assert.ok(page.errors.length);
  for (const action of [
    "flow-free",
    "flow-settle",
    "flow-payment-reject",
    "flow-reminder",
    "flow-expire",
    "flow-block",
    "flow-referral",
    "flow-credential",
  ])
    assert.equal(controller.actions[action], undefined);
  assert.equal(JSON.stringify(page.state.journey), before);
});

test("checkout failure never saves a payment or activates the business", async (t) => {
  const page = session(t);
  const original = process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
  process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = "17";
  t.after(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_PLAN_ANUAL_ID;
    else process.env.NEXT_PUBLIC_PLAN_ANUAL_ID = original;
  });
  t.mock.method(globalThis, "fetch", async () =>
    response({ detail: "Pasarela no disponible" }, 503),
  );
  const controller = createPaymentsController(page.scope);
  const before = JSON.stringify(page.state.journey);
  const button = page.dom.window.document.createElement("button");
  button.dataset.plan = "premium-anual";
  await controller.actions["flow-plan"](button);
  assert.equal(page.state.checkout, undefined);
  assert.equal(JSON.stringify(page.state.journey), before);
  assert.equal(page.routes.length, 0);
  assert.match(page.errors.join(" "), /Pasarela no disponible/);
});

test("pending, rejected and failed verification cannot activate a subscription", async (t) => {
  const page = session(t);
  const controller = createPaymentsController(page.scope);
  const before = JSON.stringify(page.state.journey);
  let status = "PENDING";
  t.mock.method(globalThis, "fetch", async () =>
    status === "ERROR"
      ? response({ detail: "No se pudo verificar" }, 502)
      : response({ status, mensaje: status, suscripcion_activada: false }),
  );
  for (status of ["PENDING", "REJECTED", "ERROR"]) {
    page.state.checkout = {
      transaction_id: "SUB-21-A1B2C3D4",
      deeplink: "https://pagos.deunaapp.com/pay/17",
    };
    await controller.actions["flow-payment-verify"](
      page.dom.window.document.createElement("button"),
    );
    assert.equal(page.state.checkout.suscripcion_activada === true, false);
    assert.equal(page.state.serverSubscription, undefined);
    assert.equal(JSON.stringify(page.state.journey), before);
    assert.doesNotMatch(
      checkout(page.state, {}),
      /Pago confirmado|Descargar la aplicación/,
    );
  }
});

test("only confirmed verification exposes app access and refreshes the server subscription", async (t) => {
  const page = session(t);
  page.state.checkout = {
    transaction_id: "SUB-21-A1B2C3D4",
    deeplink: "https://pagos.deunaapp.com/pay/17",
  };
  const calls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      calls.push(url);
      if (url.endsWith("/verify")) {
        assert.deepEqual(JSON.parse(String(options.body)), {
          transaction_ref: "SUB-21-A1B2C3D4",
        });
        return response({
          status: "APPROVED",
          mensaje: "Plan activado.",
          suscripcion_activada: true,
        });
      }
      return response({
        plan_nombre: "Premium Anual",
        estado: "ACTIVA",
        fecha_vencimiento: "2027-10-28T00:00:00",
        dias_restantes: 365,
      });
    },
  );
  const before = JSON.stringify(page.state.journey);
  await createPaymentsController(page.scope).actions["flow-payment-verify"](
    page.dom.window.document.createElement("button"),
  );
  assert.equal(calls.length, 2);
  assert.match(calls[1], /\/api\/pagos\/mi-suscripcion$/);
  assert.equal(page.state.serverSubscription!.estado, "ACTIVA");
  assert.equal(JSON.stringify(page.state.journey), before);
  assert.match(
    checkout(page.state, {}),
    /Pago confirmado|Descargar la aplicación/,
  );
});

test("profile HTTP failure keeps server-backed values unchanged", async (t) => {
  const page = session(t);
  t.mock.method(globalThis, "fetch", async () =>
    response({ detail: "No autorizado" }, 403),
  );
  const form = page.dom.window.document.querySelector<HTMLFormElement>("form")!;
  await createProfileController(page.ctx).forms["profile-form"](form, null);
  assert.equal(page.state.business.businessName, "Nombre guardado");
  assert.equal(page.state.currentUser!.businessName, "Nombre guardado");
  assert.equal(page.routes.length, 0);
  assert.match(page.errors.join(" "), /No autorizado/);
});

test("profile uses only supported provider fields and the server response", async (t) => {
  const page = session(t);
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      assert.match(url, /\/api\/providers\/21$/);
      assert.equal(options.method, "PUT");
      assert.deepEqual(JSON.parse(String(options.body)), {
        nombre_comercial: "Nombre solicitado",
      });
      return response({ id: 21, nombre_comercial: "Nombre confirmado" });
    },
  );
  const form = page.dom.window.document.querySelector<HTMLFormElement>("form")!;
  await createProfileController(page.ctx).forms["profile-form"](form, null);
  assert.equal(page.state.business.businessName, "Nombre confirmado");
  assert.equal(page.state.currentUser!.businessName, "Nombre confirmado");
  assert.deepEqual(page.routes, ["perfil"]);
});

test("business pages omit simulated metrics, credentials and app-only settings", (t) => {
  const page = session(t);
  const markup =
    home(page.state) + profile(page.state) + subscriptions(page.state);
  assert.doesNotMatch(
    markup,
    /demo|simula|credencial|#tipo-letra|#chats|flow-free|flow-expire|flow-referral|flow-settle|metricas/i,
  );
  assert.ok(
    markup.indexOf("Premium mensual") < markup.indexOf("Premium semestral"),
  );
  assert.ok(
    markup.indexOf("Premium semestral") < markup.indexOf("Premium anual"),
  );
  for (const route of [
    "identidad",
    "solicitud",
    "suscripciones",
    "perfil",
    "direcciones",
    "cuentas-bancarias",
    "gestion-cuentas",
    "notificaciones",
  ])
    assert.match(markup, new RegExp(`href="#${route}"`));
  assert.match(markup, /data-action="logout"/);
});
