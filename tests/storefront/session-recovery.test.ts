import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { setup } from "./dom-helper.ts";
import { mountStorefront } from "../../src/storefront/app/main.ts";
import { setToken } from "../../src/storefront/api.ts";

function server(path: string) {
  if (path === "/api/providers/")
    return { id: 21, nombre_comercial: "Mi comercio", estado: "ACTIVO" };
  if (path === "/api/bancos/")
    return [
      { id: 1, nombre_banco: "BANCO", tipo_entidad: "BANCO", estado: "ACTIVO" },
    ];
  if (path === "/api/categorias")
    return [{ id: 3, nombre: "Comercio", estado: "ACTIVO" }];
  if (path === "/api/stores/") return { items: [], total_pages: 1 };
  return [];
}

test("a saved session preserves its private route until authentication finishes", async (t) => {
  let dispose = () => {};
  t.after(() => dispose());
  const page = setup(t);
  setToken("valid-token");
  page.window.history.replaceState(null, "", "#perfil");
  let completeIdentity!: (response: Response) => void;
  const identity = new Promise<Response>((resolve) => {
    completeIdentity = resolve;
  });
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, init?: RequestInit) => {
      assert.equal(init?.method || "GET", "GET");
      const path = new URL(url).pathname;
      return path === "/api/auth/decode-token"
        ? identity
        : Response.json(server(path));
    },
  );
  dispose = mountStorefront();
  await setImmediate();
  assert.equal(page.window.location.hash, "#perfil");
  completeIdentity(
    Response.json({ subject: "7", email: "business@example.com" }),
  );
  await setImmediate();
  assert.equal(page.window.location.hash, "#perfil");
  assert.doesNotMatch(
    page.window.document.querySelector("h1")!.textContent!,
    /Inicia sesión/,
  );
  assert.equal(page.window.document.querySelector("#access-form"), null);
});

test("an invalid saved session redirects to access after validation", async (t) => {
  let dispose = () => {};
  t.after(() => dispose());
  const page = setup(t);
  setToken("expired-token");
  page.window.history.replaceState(null, "", "#perfil");
  t.mock.method(globalThis, "fetch", async (url: string) =>
    new URL(url).pathname === "/api/auth/decode-token"
      ? Response.json({ detail: "Sesión caducada" }, { status: 401 })
      : Response.json(server(new URL(url).pathname)),
  );
  dispose = mountStorefront();
  await setImmediate();
  await setImmediate();
  assert.equal(page.window.location.hash, "#acceso");
  assert.ok(page.window.document.querySelector("#access-form"));
  assert.equal(page.window.sessionStorage.getItem("tb_business_token"), null);
});

test("restoring a session at payment recovers its reference without trusting approval flags", async (t) => {
  let dispose = () => {};
  t.after(() => dispose());
  const page = setup(t);
  setToken("valid-token");
  page.window.history.replaceState(null, "", "#pago");
  page.window.sessionStorage.setItem(
    "tb_checkout_21",
    JSON.stringify({
      transaction_id: "SUB-21-A1B2C3D4",
      deeplink: "https://pagos.deunaapp.com/pay/17",
      status: "APPROVED",
      suscripcion_activada: true,
    }),
  );
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, init?: RequestInit) => {
      assert.equal(init?.method || "GET", "GET");
      const path = new URL(url).pathname;
      return Response.json(
        path === "/api/auth/decode-token"
          ? { subject: "7", email: "business@example.com" }
          : server(path),
      );
    },
  );
  dispose = mountStorefront();
  await setImmediate();
  await setImmediate();
  assert.equal(page.window.location.hash, "#pago");
  assert.match(
    page.window.document.getElementById("app")!.textContent!,
    /SUB-21-A1B2C3D4/,
  );
  assert.ok(
    page.window.document.querySelector('[data-action="flow-payment-verify"]'),
  );
  assert.doesNotMatch(
    page.window.document.getElementById("app")!.textContent!,
    /Pago confirmado/,
  );
});

test("an unmounted session request cannot redraw or change authentication", async (t) => {
  const page = setup(t);
  setToken("valid-token");
  page.window.history.replaceState(null, "", "#perfil");
  let completeIdentity!: (response: Response) => void;
  const identity = new Promise<Response>((resolve) => {
    completeIdentity = resolve;
  });
  t.mock.method(globalThis, "fetch", async (url: string) =>
    new URL(url).pathname === "/api/auth/decode-token"
      ? identity
      : Response.json(server(new URL(url).pathname)),
  );
  let ready = 0;
  page.window.addEventListener("business-session-ready", () => {
    ready++;
  });
  const dispose = mountStorefront();
  dispose();
  page.window.document.getElementById("app")!.textContent =
    "Contenido posterior";
  completeIdentity(
    Response.json({ subject: "7", email: "business@example.com" }),
  );
  await setImmediate();
  assert.equal(ready, 0);
  assert.equal(
    page.window.document.getElementById("app")!.textContent,
    "Contenido posterior",
  );
});
