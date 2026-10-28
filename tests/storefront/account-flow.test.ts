import assert from "node:assert/strict";
import test from "node:test";
import { setup } from "./dom-helper.ts";
import { registrationFixture } from "./fixtures.ts";
import {
  requestRegistration,
  createOtpController,
} from "../../src/storefront/features/account/otp-controller.ts";
import { otpDialog } from "../../src/storefront/features/account/views.ts";
import { getToken } from "../../src/storefront/api.ts";
import { routeRedirect } from "../../src/storefront/app/routes.ts";

function completeDraft(page: ReturnType<typeof setup>) {
  const state = page.state();
  state.journey = registrationFixture();
  state.business = {
    businessName: "Mi comercio",
    contactPhone: "0999999999",
    activityIds: ["3"],
  };
  state.registration = {
    email: "fixture@example.com",
    password: "Password1!",
    passwordConfirmation: "Password1!",
    termsAccepted: true,
    privacyAccepted: true,
  };
  state.registrationAccepted = true;
  for (const key of [
    "tax.rucDocument",
    "tax.selfie",
    "bank.bankCertificate",
    "locals.0.photos.facade",
    "locals.0.photos.sign",
    "locals.0.photos.interior1",
    "locals.0.photos.interior2",
  ])
    page.runtime.localFiles[key] = new page.window.File(
      ["contenido"],
      key + ".jpg",
      { type: "image/jpeg" },
    );
}
function catalog(path: string) {
  if (path === "/api/bancos/")
    return [
      {
        id: 12,
        nombre_banco: "BANCO REAL",
        tipo_entidad: "BANCO",
        estado: "ACTIVO",
      },
    ];
  if (path === "/api/categorias")
    return [{ id: 3, nombre: "Comercio", estado: "ACTIVO" }];
  if (path === "/api/ubicaciones/provincias")
    return [{ id: 91, nombre: "Azuay" }];
  if (path.endsWith("/cantones")) return [{ id: 92, nombre: "Cuenca" }];
  if (path.endsWith("/parroquias")) return [{ id: 93, nombre: "Cuenca" }];
  throw Error("Unexpected request " + path);
}

test("requesting a code sends the complete business payload without creating a session", async (t) => {
  const page = setup(t);
  completeDraft(page);
  let payload: any;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      const path = new URL(url).pathname;
      if (path === "/api/auth/request-verification") {
        payload = JSON.parse(String(options.body));
        return Response.json({ message: "Código enviado" });
      }
      return Response.json(catalog(path));
    },
  );
  await requestRegistration(page.runtime, null);
  assert.equal(payload.user_data.usuario.email, "fixture@example.com");
  assert.deepEqual(payload.user_data.categoria_ids, [3]);
  assert.equal(payload.user_data.locales[0].direcciones[0].parroquia_id, 93);
  assert.equal(page.state().registrationRequested, true);
  assert.equal(page.state().authenticated, false);
  assert.equal(getToken(), null);
});
test("editing a pending draft invalidates its code payload until a new request", (t) => {
  const page = setup(t);
  completeDraft(page);
  page.state().registrationRequested = true;
  page.state().signupPayload = { usuario: { email: "fixture@example.com" } };
  page.route("identidad");
  const input =
    page.window.document.querySelector<HTMLInputElement>('[name="tax.ruc"]')!;
  input.value = "0102030405002";
  page.flow.input(input);
  assert.equal(page.state().signupPayload, undefined);
  assert.equal(routeRedirect("verificar", page.state()), "identidad");
});

test("a rejected code cannot authenticate, approve documents or discard the draft", async (t) => {
  const page = setup(t);
  completeDraft(page);
  page.state().signupPayload = { usuario: { email: "fixture@example.com" } };
  page.runtime.openDialog("Verificar", otpDialog("fixture@example.com"));
  const input = page.window.document.getElementById(
    "otp-code",
  ) as HTMLInputElement;
  input.value = "abcdef";
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ detail: "Código expirado" }, { status: 400 }),
  );
  await createOtpController(page.runtime).forms["otp-form"](
    page.window.document.getElementById("otp-form") as HTMLFormElement,
    null,
  );
  assert.equal(page.state().authenticated, false);
  assert.equal(page.state().verification.status, "incomplete");
  assert.equal(page.state().registration.password, "Password1!");
  assert.ok(page.state().signupPayload);
  assert.match(
    page.window.document.getElementById("otp-error")!.textContent!,
    /Código expirado/,
  );
});

test("only server registration followed by login creates a session and sends original documents", async (t) => {
  const page = setup(t);
  completeDraft(page);
  page.state().signupPayload = { usuario: { email: "fixture@example.com" } };
  page.runtime.openDialog("Verificar", otpDialog("fixture@example.com"));
  (page.window.document.getElementById("otp-code") as HTMLInputElement).value =
    "a1b2c3";
  const paths: string[] = [];
  let multipart: FormData | undefined;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      const path = new URL(url).pathname;
      paths.push(path);
      if (path.endsWith("/verify-and-register")) {
        multipart = options.body as FormData;
        return Response.json({ usuario: { id: 1 }, proveedor: { id: 7 } });
      }
      if (path.endsWith("/login"))
        return Response.json({
          access_token: "session-token",
          refresh_token: "refresh-token",
          user_id: 1,
        });
      if (path === "/api/providers/")
        return Response.json({
          id: 7,
          nombre_comercial: "Mi comercio",
          estado: "PENDIENTE",
        });
      throw Error("Unexpected path");
    },
  );
  await createOtpController(page.runtime).forms["otp-form"](
    page.window.document.getElementById("otp-form") as HTMLFormElement,
    null,
  );
  assert.deepEqual(paths, [
    "/api/auth/verify-and-register",
    "/api/auth/login",
    "/api/providers/",
  ]);
  assert.equal(multipart!.getAll("documento_fotos_establecimiento").length, 4);
  assert.equal(multipart!.get("code"), "a1b2c3");
  assert.equal(getToken(), "session-token");
  assert.equal(page.state().authenticated, true);
  assert.equal(page.state().verification.status, "incomplete");
  assert.equal(page.state().registration.password, "");
  assert.equal(page.state().signupPayload, undefined);
});
