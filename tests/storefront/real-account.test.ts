import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  clearSession,
  getToken,
  request,
  setToken,
} from "../../src/storefront/api.ts";
import { signupIdentity } from "../../src/storefront/features/account/model.ts";
import { emptyIdentity } from "../../src/storefront/features/identity/model.ts";

const originalFetch = globalThis.fetch;
const storage = new Map<string, string>();
Object.defineProperty(globalThis, "sessionStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  },
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  clearSession();
});

test("backend failure is an error and cannot create a local session", async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ detail: "Código expirado" }), {
      status: 400,
    });
  await assert.rejects(
    request("/api/auth/verify-and-register", {
      method: "POST",
      body: new FormData(),
    }),
    /Código expirado/,
  );
  assert.equal(getToken(), null);
});

test("multipart keeps its boundary and business token stays separate from admin", async () => {
  setToken("business-access");
  storage.set("token", "admin-access");
  let headers: Headers;
  globalThis.fetch = async (_url, options) => {
    headers = new Headers(options?.headers);
    return new Response(JSON.stringify({ id: 5 }), { status: 201 });
  };
  const result = await request<{ id: number }>(
    "/api/identity-updates/provider/5",
    { method: "POST", body: new FormData() },
  );
  assert.equal(result.id, 5);
  assert.equal(headers!.get("content-type"), null);
  assert.equal(headers!.get("authorization"), "Bearer business-access");
});

test("network and invalid successful responses never become successful data", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(request("/api/providers/"), /conexión|red/i);
  globalThis.fetch = async () =>
    new Response("<html>bad gateway</html>", { status: 200 });
  await assert.rejects(request("/api/providers/"), /respuesta/i);
});

test("natural signup uses the owner identity rather than a third party bank holder", () => {
  const identity = {
    ...emptyIdentity(),
    personType: "Persona natural",
    ruc: "0102030405001",
    firstName: "Ana",
    lastName: "Lopez",
    birthDate: "1990-01-01",
    gender: "Femenino",
    activityStart: "2020-01-01",
    holderId: "9999999999",
  };
  const payload = signupIdentity(identity);
  assert.equal(payload.cedula, "0102030405");
  assert.equal(payload.tipo_persona, "N");
  assert.equal(payload.sexo_representante, "F");
  assert.equal(payload.razon_social, "Ana Lopez");
});
