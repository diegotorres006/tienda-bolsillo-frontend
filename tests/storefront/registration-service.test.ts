import assert from "node:assert/strict";
import test from "node:test";
import type { ControllerContext } from "../../src/storefront/domain/types.ts";
import { createInitialState } from "../../src/storefront/app/state.ts";
import { registrationFixture as example } from "./fixtures.ts";
import {
  buildSignupBusiness,
  signupDocuments,
} from "../../src/storefront/features/registration/service.ts";
import * as registrationService from "../../src/storefront/features/registration/service.ts";
import { request as requestView } from "../../src/storefront/features/identity/views.ts";
import { localsStep } from "../../src/storefront/features/registration/locals-view.ts";
import {
  institutionType,
  setInstitutions,
} from "../../src/storefront/features/banking/institutions.ts";
import { validateBank } from "../../src/storefront/features/banking/model.ts";
import { JSDOM } from "jsdom";

function draft() {
  const state = createInitialState();
  state.journey = example();
  state.business = {
    businessName: "Mi comercio",
    contactPhone: "0999999999",
    activityIds: ["3"],
  };
  state.currentUser = {
    userId: 1,
    providerId: 7,
    email: "fixture@example.com",
    businessName: "Mi comercio",
    providerState: "PENDIENTE",
  };
  state.journey.locals[0].provinceId = "01";
  state.journey.locals[0].cantonId = "0101";
  state.journey.locals[0].parishId = "010101";
  state.journey.bank.bank = "BANCO REAL";
  const localFiles: Record<string, File> = {};
  for (const key of [
    "tax.rucDocument",
    "tax.selfie",
    "bank.bankCertificate",
    "locals.0.photos.facade",
    "locals.0.photos.sign",
    "locals.0.photos.interior1",
    "locals.0.photos.interior2",
  ])
    localFiles[key] = new File(["archivo"], key + ".pdf", {
      type: "application/pdf",
    });
  return { state: () => state, localFiles } as Pick<
    ControllerContext,
    "state" | "localFiles"
  >;
}

function catalogs(path: string) {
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
  if (path === "/api/ubicaciones/provincias/91/cantones")
    return [{ id: 92, nombre: "Cuenca" }];
  if (path === "/api/ubicaciones/cantones/92/parroquias")
    return [
      { id: 93, nombre: "Bellavista" },
      { id: 671, nombre: "Huayna Cápac" },
      { id: 482, nombre: "El Valle" },
    ];
  if (path === "/api/providers/") return { id: 7 };
  return undefined;
}

test("signup uses real bank, category and geography ids and preserves hours with the address", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json(catalogs(new URL(url).pathname)),
  );
  const ctx = draft();
  const payload = await buildSignupBusiness(ctx.state());
  assert.deepEqual(payload.categoria_ids, [3]);
  assert.equal(payload.cuentas[0].banco_id, 12);
  const address = payload.locales[0].direcciones[0];
  assert.equal(address.provincia_id, 91);
  assert.equal(address.canton_id, 92);
  assert.equal(address.parroquia_id, 93);
  assert.deepEqual(
    JSON.parse(address.detalles).TiendaBolsillo.horarios,
    ctx.state().journey.locals[0].hours,
  );
  assert.equal(payload.locales[0].telefonos[0].numero, "0999999999");
});

test("signup sends original files and rejects stale metadata without originals", () => {
  const ctx = draft();
  const docs = signupDocuments(ctx);
  assert.equal(docs.length, 7);
  assert.equal(docs[0][1], ctx.localFiles["tax.rucDocument"]);
  assert.equal(
    docs.filter(([field]) => field === "documento_fotos_establecimiento")
      .length,
    4,
  );
  delete ctx.localFiles["tax.rucDocument"];
  assert.throws(() => signupDocuments(ctx), /archivos originales/);
});

test("the parish selector keeps INEC codes and hides entries absent from the server", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json(catalogs(new URL(url).pathname)),
  );
  const ctx = draft();
  const local = ctx.state().journey.locals[0];
  await registrationService.loadLocationCatalog(local, undefined, true);
  const dom = new JSDOM(localsStep(ctx.state(), {}));
  t.after(() => dom.window.close());
  const select = dom.window.document.querySelector<HTMLSelectElement>(
    '[name="locals.0.parishId"]',
  )!;
  assert.equal(select.disabled, false);
  assert.deepEqual(
    Array.from(select.options, (option) => option.value).filter(Boolean),
    ["010101", "010107", "010170"],
  );
  assert.equal(select.querySelector('[value="010150"]'), null);
  for (const [parishId, expected] of [
    ["010107", 671],
    ["010170", 482],
  ] as const) {
    local.parishId = parishId;
    const result = await registrationService.resolveLocation(local);
    assert.equal(result.parroquia_id, expected);
    assert.equal(result.canton_id, 92);
  }
  local.parishId = "010150";
  await assert.rejects(
    registrationService.resolveLocation(local),
    /Selecciona la parroquia/,
  );
});

test("stored parish aliases hydrate back to their INEC codes", async (t) => {
  const ctx = draft();
  let parish = { id: 671, nombre: "Huayna Cápac" };
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const path = new URL(url).pathname;
    if (path === "/api/stores/")
      return Response.json({
        items: [{ id: 400, tipo_local: "MATRIZ", nombre_local: "Matriz" }],
      });
    if (path === "/api/addresses/")
      return Response.json({
        items: [{
          id: 500,
          referencia: "Dirección guardada",
          latitud: "-2.9",
          longitud: "-79",
          provincia: { id: 91, nombre: "Azuay" },
          canton: { id: 92, nombre: "Cuenca" },
          parroquia: parish,
        }],
      });
    return Response.json(catalogs(path));
  });
  for (const [nombre, id, expected] of [
    ["Huayna Cápac", 671, "010107"],
    ["El Valle", 482, "010170"],
  ] as const) {
    parish = { id, nombre };
    await registrationService.loadStores(ctx);
    const local = ctx.state().journey.locals[0];
    assert.equal(local.parishId, expected);
    assert.equal(local.address, "Dirección guardada");
    assert.equal(local.addressId, 500);
    assert.equal(
      registrationService.locationParishes(local).options.some(
        (option) => option.id === expected,
      ),
      true,
    );
  }
});

test("catalog failures show a retry and retry preserves the selected location", async (t) => {
  const ctx = draft();
  const local = ctx.state().journey.locals[0];
  local.parishId = "010107";
  const before = structuredClone(local);
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ detail: "Catálogo no disponible" }, { status: 503 }),
  );
  await registrationService.loadLocationCatalog(local, undefined, true);
  const failed = new JSDOM(localsStep(ctx.state(), {}));
  t.after(() => failed.window.close());
  assert.match(failed.window.document.querySelector('[role="alert"]')!.textContent!, /Catálogo no disponible/);
  assert.ok(failed.window.document.querySelector('[data-action="flow-location-refresh"]'));
  assert.equal(failed.window.document.querySelector<HTMLSelectElement>('[name="locals.0.parishId"]')!.disabled, true);
  t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json(catalogs(new URL(url).pathname)),
  );
  await registrationService.loadLocationCatalog(local, undefined, true);
  assert.equal(registrationService.locationParishes(local).error, undefined);
  assert.deepEqual(local, before);
});

test("restoring stores loads the selected canton before its parish selector is used", async (t) => {
  const ctx = draft();
  const calls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const path = new URL(url).pathname;
    calls.push(path);
    if (path === "/api/stores/")
      return Response.json({ items: [{ id: 400, tipo_local: "MATRIZ" }] });
    if (path === "/api/addresses/")
      return Response.json({
        items: [{
          id: 500,
          referencia: "Local guardado",
          latitud: "-3.16",
          longitud: "-79.15",
          provincia: { id: 91, nombre: "Azuay" },
          canton: { id: 211, nombre: "Girón" },
          parroquia: { id: 319, nombre: "Girón" },
        }],
      });
    if (path === "/api/ubicaciones/provincias/91/cantones")
      return Response.json([{ id: 211, nombre: "Girón" }]);
    if (path === "/api/ubicaciones/cantones/211/parroquias")
      return Response.json([{ id: 319, nombre: "Girón" }]);
    return Response.json(catalogs(path));
  });
  await registrationService.loadStores(ctx);
  const local = ctx.state().journey.locals[0];
  assert.equal(local.parishId, "010250");
  assert.deepEqual(
    registrationService.locationParishes(local).options.map((p) => p.id),
    ["010250"],
  );
  assert.ok(calls.includes("/api/ubicaciones/cantones/211/parroquias"));
});

test("a pending catalog request cannot overwrite a location chosen afterward", { timeout: 1000 }, async (t) => {
  const ctx = draft();
  const local = ctx.state().journey.locals[0];
  let complete!: (value: Response) => void;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const path = new URL(url).pathname;
    if (path.endsWith("/parroquias"))
      return new Promise<Response>((resolve) => { complete = resolve; });
    return Response.json(catalogs(path));
  });
  const pending = registrationService.loadLocationCatalog(local, undefined, true);
  while (!complete) await new Promise((resolve) => setImmediate(resolve));
  assert.equal(registrationService.locationParishes(local).loading, true);
  local.provinceId = "02";
  local.cantonId = "0201";
  local.parishId = "020150";
  local.address = "Dirección elegida después";
  const selected = structuredClone(local);
  complete(Response.json(catalogs("/api/ubicaciones/cantones/92/parroquias")));
  await pending;
  assert.deepEqual(local, selected);
  assert.deepEqual(registrationService.locationParishes(local).options, []);
});
test("saving hours preserves existing address notes and unrelated metadata", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json(catalogs(new URL(url).pathname)),
  );
  for (const original of [
    "Referencia adicional de la dirección",
    JSON.stringify({ otro_sistema: { codigo: "A" } }),
  ]) {
    const ctx = draft();
    ctx.state().journey.locals[0].addressDetails = original;
    const payload = await buildSignupBusiness(ctx.state());
    const details = JSON.parse(payload.locales[0].direcciones[0].detalles);
    assert.deepEqual(
      details.TiendaBolsillo.horarios,
      ctx.state().journey.locals[0].hours,
    );
    if (original.startsWith("{"))
      assert.deepEqual(details.otro_sistema, { codigo: "A" });
    else assert.equal(details.texto, original);
  }
});
test("a server request remains visible after reloading without a local snapshot", async (t) => {
  const ctx = draft();
  t.mock.method(globalThis, "fetch", async () =>
    Response.json([
      {
        id: 9,
        estado: "PENDIENTE",
        documentos: [{ nombre_archivo: "ruc.pdf" }],
      },
    ]),
  );
  await registrationService.loadRegistrationStatus(ctx);
  assert.equal(ctx.state().verification.status, "submitted");
  assert.equal(ctx.state().journey.submitted, null);
  const markup = requestView(ctx.state());
  assert.match(markup, /Solicitud 9 recibida/);
  assert.match(markup, /ruc.pdf/);
  assert.doesNotMatch(markup, /Aún no hay una solicitud/);
});

test("an identity HTTP failure preserves the draft and original files", async (t) => {
  const ctx = draft();
  ctx.state().journey.locals[0].serverId = 40;
  ctx.state().journey.locals[0].addressId = 50;
  const before = structuredClone(ctx.state().journey.tax);
  const file = ctx.localFiles["tax.rucDocument"];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const path = new URL(url).pathname;
    if (path.startsWith("/api/identity-updates/"))
      return Response.json({ detail: "Documento rechazado" }, { status: 422 });
    return Response.json(
      catalogs(path) || { id: path.startsWith("/api/addresses/") ? 50 : 40 },
    );
  });
  assert.equal(typeof registrationService.submitIdentityUpdate, "function");
  await assert.rejects(
    () => registrationService.submitIdentityUpdate(ctx),
    /Documento rechazado/,
  );
  assert.deepEqual(ctx.state().journey.tax, before);
  assert.equal(ctx.state().journey.submitted, null);
  assert.equal(ctx.localFiles["tax.rucDocument"], file);
});

test("identity submission sends multipart documents and only accepts the server result", async (t) => {
  const ctx = draft();
  ctx.state().journey.locals[0].serverId = 40;
  ctx.state().journey.locals[0].addressId = 50;
  let submitted: FormData | undefined;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      const path = new URL(url).pathname;
      if (path.startsWith("/api/identity-updates/")) {
        submitted = options.body as FormData;
        assert.equal(new Headers(options.headers).has("Content-Type"), false);
        return Response.json({ id: 9, estado: "PENDIENTE" }, { status: 201 });
      }
      return Response.json(
        catalogs(path) || { id: path.startsWith("/api/addresses/") ? 50 : 40 },
      );
    },
  );
  assert.equal(typeof registrationService.submitIdentityUpdate, "function");
  await registrationService.submitIdentityUpdate(ctx);
  assert.ok(ctx.state().journey.submitted);
  assert.ok(submitted);
  assert.equal(submitted.getAll("documento_fotos_establecimiento").length, 4);
  assert.equal(submitted.getAll("documento_cedula").length, 1);
  const payload = JSON.parse(String(submitted.get("payload")));
  assert.equal(payload.cuenta_banco_id, 12);
  assert.equal(payload.pre_tipo_persona, "N");
  assert.equal(payload.pre_ruc, ctx.state().journey.tax.ruc);
});

test("identity update derives pre_razon_social from natural holder names when legalName is empty", async (t) => {
  const ctx = draft();
  ctx.state().journey.tax.personType = "Persona natural";
  ctx.state().journey.tax.legalName = "";
  ctx.state().journey.locals[0].serverId = 40;
  ctx.state().journey.locals[0].addressId = 50;
  let submitted: FormData | undefined;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      const path = new URL(url).pathname;
      if (path.startsWith("/api/identity-updates/")) {
        submitted = options.body as FormData;
        return Response.json({ id: 10, estado: "PENDIENTE" }, { status: 201 });
      }
      return Response.json(
        catalogs(path) || { id: path.startsWith("/api/addresses/") ? 50 : 40 },
      );
    },
  );
  await registrationService.submitIdentityUpdate(ctx);
  const payload = JSON.parse(String(submitted?.get("payload")));
  assert.equal(payload.pre_razon_social, "Ana Maria Lopez Perez");
});

test("real server canton and parish aliases resolve and hydrate back to INEC codes", async (t) => {
  const ctx = draft();
  const local = ctx.state().journey.locals[0];
  local.provinceId = "18";
  local.cantonId = "1802";
  local.parishId = "180250";
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const path = new URL(url).pathname;
    if (path === "/api/ubicaciones/provincias")
      return Response.json([{ id: 18, nombre: "Tungurahua" }]);
    if (path === "/api/ubicaciones/provincias/18/cantones")
      return Response.json([{ id: 180, nombre: "Baños" }]);
    if (path === "/api/ubicaciones/cantones/180/parroquias")
      return Response.json([{ id: 1800, nombre: "Baños" }]);
    if (path === "/api/ubicaciones/provincias/22/cantones")
      return Response.json([{ id: 220, nombre: "Francisco de Orellana" }]);
    if (path === "/api/ubicaciones/cantones/220/parroquias")
      return Response.json([
        { id: 2200, nombre: "El Coca (puerto Francisco de Orellana)" },
      ]);
    if (path === "/api/stores/")
      return Response.json({ items: [{ id: 401, tipo_local: "MATRIZ" }] });
    if (path === "/api/addresses/")
      return Response.json({
        items: [
          {
            id: 501,
            referencia: "Centro de Baños",
            latitud: "-1.396",
            longitud: "-78.424",
            provincia: { id: 18, nombre: "Tungurahua" },
            canton: { id: 180, nombre: "Baños" },
            parroquia: { id: 1800, nombre: "Baños" },
          },
        ],
      });
    return Response.json(catalogs(path));
  });
  const resolved = await registrationService.resolveLocation(local);
  assert.deepEqual(resolved, {
    provincia_id: 18,
    canton_id: 180,
    parroquia_id: 1800,
  });
  await registrationService.loadStores(ctx);
  assert.equal(ctx.state().journey.locals[0].provinceId, "18");
  assert.equal(ctx.state().journey.locals[0].cantonId, "1802");
  assert.equal(ctx.state().journey.locals[0].parishId, "180250");
});

test("real bank catalog entries with repeated spaces validate and resolve consistently", () => {
  setInstitutions([
    {
      id: 184,
      nombre_banco: "COOPERATIVA  FORTUNA",
      tipo_entidad: "COOPERATIVA",
      estado: "ACTIVO",
    },
  ]);
  assert.equal(institutionType("COOPERATIVA  FORTUNA"), "Cooperativa");
  assert.equal(institutionType("COOPERATIVA FORTUNA"), "Cooperativa");
  const errors = validateBank({
    institutionType: "Cooperativa",
    bank: "COOPERATIVA FORTUNA",
    accountType: "Ahorro",
    accountNumber: "1234567890",
    holderName: "Juan Torres",
    holderId: "1723456789",
    bankCertificate: { name: "cert.pdf", type: "application/pdf", size: 100 },
  });
  assert.deepEqual(errors, {});
});
