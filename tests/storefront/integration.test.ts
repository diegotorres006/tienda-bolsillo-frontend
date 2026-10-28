import assert from "node:assert/strict";
import test from "node:test";
import { setup } from "./dom-helper.ts";
import { mountStorefront } from "../../src/storefront/app/main.ts";
import { createInitialState } from "../../src/storefront/app/state.ts";

test("invalid forms show one compact warning while preserving field errors", (t) => {
  const page = setup(t);
  page.route("registro");
  page.runtime.showErrors({
    email: "Introduce un correo válido.",
    password: "Completa la contraseña.",
  });
  const doc = page.window.document;
  const warning = doc.getElementById("error-summary")!;
  assert.equal(
    warning.textContent,
    "Completa o corrige los campos señalados para continuar.",
  );
  assert.equal(warning.querySelector("ul, li, a, h2"), null);
  assert.equal(warning.getAttribute("role"), "alert");
  assert.equal(doc.activeElement, warning);
  assert.equal(
    doc.getElementById("field-email-error")!.textContent,
    "Introduce un correo válido.",
  );
  assert.equal(
    doc.getElementById("field-password")!.getAttribute("aria-invalid"),
    "true",
  );
  page.runtime.showErrors({});
  assert.equal(doc.getElementById("error-summary"), null);
});

test("repeated mounting cleans listeners and exposes no scenario controls", async (t) => {
  const page = setup(t);
  t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json(
      url.includes("/bancos")
        ? [
            {
              id: 1,
              nombre_banco: "BANCO REAL",
              tipo_entidad: "BANCO",
              estado: "ACTIVO",
            },
          ]
        : [{ id: 3, nombre: "Comercio", estado: "ACTIVO" }],
    ),
  );
  const dispose = mountStorefront();
  dispose();
  const disposeAgain = mountStorefront();
  page.window.history.replaceState(null, "", "#registro");
  page.window.dispatchEvent(new page.window.Event("hashchange"));
  const input = page.window.document.getElementById(
    "field-password",
  ) as HTMLInputElement;
  page.window.document
    .querySelector<HTMLButtonElement>('[data-action="password"]')!
    .click();
  assert.equal(input.type, "text");
  assert.equal(Reflect.get(page.window, "TBDemo"), undefined);
  assert.equal(
    page.window.document.querySelector('[data-action="scenarios"]'),
    null,
  );
  disposeAgain();
});

test("every business page has return navigation and no removed main menu", (t) => {
  const page = setup(t);
  page.state().authenticated = true;
  page.state().emailVerified = true;
  for (const route of [
    "inicio",
    "perfil",
    "mi-negocio",
    "gestion-cuentas",
    "notificaciones",
    "solicitud",
    "suscripciones",
    "cuentas-bancarias",
    "direcciones",
  ]) {
    page.route(route);
    assert.ok(
      page.window.document.querySelector('[data-action="go-back"]'),
      route,
    );
    assert.equal(
      page.window.document.querySelector(".side-nav,.bottom-nav"),
      null,
    );
    assert.equal(
      page.window.document.querySelector('a[href="/login"]'),
      null,
      route,
    );
    assert.doesNotMatch(
      page.window.document.querySelector("#main-content")!.textContent!,
      /C panel|demo|simula|credencial/i,
    );
  }
});

test("initial state contains no fictitious business, password or subscription", () => {
  const state = createInitialState();
  assert.equal(state.business.businessName, "");
  assert.equal(state.account.password, "");
  assert.equal(state.serverSubscription, undefined);
  assert.equal(state.authenticated, false);
  assert.ok(
    Object.values(state.journey.locals[0].hours).every(
      (day) => day.open === "" && day.close === "",
    ),
  );
});
test("return inside registration goes to its previous step and preserves the draft", (t) => {
  const page = setup(t);
  page.state().registrationAccepted = true;
  page.state().journey.step = 2;
  page.state().journey.tax.legalName = "Mi titular";
  page.route("identidad");
  page.runtime.back();
  assert.equal(page.state().journey.step, 1);
  assert.equal(page.state().journey.tax.legalName, "Mi titular");
  assert.equal(page.window.location.hash, "#identidad");
});
