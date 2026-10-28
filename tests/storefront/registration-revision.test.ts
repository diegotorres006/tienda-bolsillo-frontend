import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import type { FlowScope } from "../../src/storefront/app/journey/scope.ts";
import { createInitialState } from "../../src/storefront/app/state.ts";
import { geography } from "../../src/storefront/features/catalogs/data.ts";
import { createHoursController } from "../../src/storefront/features/locations/hours-controller.ts";
import { openingHours } from "../../src/storefront/features/locations/hours-view.ts";
import { coordinatePoint } from "../../src/storefront/features/locations/map.ts";
import { registrationFixture as example } from "./fixtures.ts";
import { taxStep } from "../../src/storefront/features/registration/tax-view.ts";
import {
  validateLocal,
  validateTax,
} from "../../src/storefront/features/registration/validation.ts";
import { setup } from "./dom-helper.ts";
import { loadLocationCatalog } from "../../src/storefront/features/registration/service.ts";

test("the local INEC catalogue covers Ecuador and keeps parish codes under their canton", () => {
  assert.equal(geography.length, 24);
  const cantons = geography.flatMap((province) => province.cantons);
  const parishes = cantons.flatMap((canton) => canton.parishes);
  assert.equal(cantons.length, 222);
  assert.equal(parishes.length, 1315);
  assert.equal(
    new Set(parishes.map((parish) => parish.id)).size,
    parishes.length,
  );
  for (const province of geography) {
    assert.match(province.id, /^\d{2}$/);
    assert.ok(province.cantons.length);
    for (const canton of province.cantons) {
      assert.ok(canton.id.startsWith(province.id));
      assert.ok(canton.parishes.length);
      for (const parish of canton.parishes)
        assert.ok(parish.id.startsWith(canton.id));
    }
  }
  assert.equal(
    geography.find((province) => province.id === "01")?.cantons[0].id,
    "0101",
  );
  assert.ok(
    parishes.some(
      (parish) => parish.id === "010101" && parish.name === "BELLAVISTA",
    ),
  );
});

test("holders and representatives choose a valid gender from a select", () => {
  const state = createInitialState();
  state.journey = example();
  for (const [personType, name] of [
    ["Persona natural", "gender"],
    ["Persona jurídica", "representativeGender"],
  ]) {
    state.journey.tax.personType = personType;
    const doc = new JSDOM(taxStep(state, {})).window.document;
    const select = doc.querySelector<HTMLSelectElement>(
      `select[name="tax.${name}"]`,
    );
    assert.ok(select);
    assert.deepEqual(
      Array.from(select.options, (option) => option.value),
      ["", "Masculino", "Femenino"],
    );
    assert.ok(select.required);
    assert.ok(validateTax({ ...state.journey.tax, [name]: "" })[name]);
    assert.ok(
      validateTax({ ...state.journey.tax, [name]: "Texto libre" })[name],
    );
  }
});

test("the RUC upload uses the document icon", () => {
  const state = createInitialState();
  state.journey.tax.personType = "Persona natural";
  const doc = new JSDOM(taxStep(state, {})).window.document;
  const path = doc
    .querySelector('[data-flow-file="tax.rucDocument"]')
    ?.parentElement?.querySelector("svg path");
  assert.match(path?.getAttribute("d") || "", /M5 2h9/);
});

test("opening hours reject closed days, incomplete times and reversed intervals", () => {
  const local = example().locals[0];
  assert.equal(validateLocal(local).hours, undefined);
  for (const hours of Object.values(local.hours)) hours.closed = true;
  assert.ok(validateLocal(local).hours);
  local.hours.week.closed = false;
  for (const [open, close] of [
    ["", "18:00"],
    ["08:00", ""],
    ["18:00", "08:00"],
    ["08:00", "08:00"],
    ["25:00", "18:00"],
  ]) {
    local.hours.week = { closed: false, open, close };
    assert.ok(validateLocal(local).hours);
  }
  local.hours.week = { closed: false, open: "00:00", close: "23:59" };
  assert.equal(validateLocal(local).hours, undefined);
});

test("confirming a time rejects a closing hour before opening without changing the saved schedule", () => {
  const journey = example();
  const doc = new JSDOM(openingHours(journey.locals[0], 0, {})).window.document;
  const group = doc.querySelector<HTMLElement>(
    '[data-local-time="locals.0.hours.week.close"]',
  )!;
  const selects = group.querySelectorAll<HTMLSelectElement>("select");
  assert.ok(Array.from(selects).every((select) => select.required));
  selects[0].value = "07";
  selects[1].value = "00";
  selects[2].value = "AM";
  let saved = false;
  const controller = createHoursController({
    journey: () => journey,
    state: () => ({ errors: {} }),
    ctx: { render: () => {} },
    set: () => {
      saved = true;
    },
  } as unknown as FlowScope);
  controller.actions["time-confirm"](
    group.querySelector<HTMLButtonElement>('[data-action="time-confirm"]')!,
  );
  assert.equal(saved, false);
  assert.match(group.textContent || "", /anterior al cierre/);
  assert.equal(journey.locals[0].hours.week.close, "18:00");
});

test("changing province clears its dependent canton, parish and selected map point", (t) => {
  const page = setup(t);
  const state = page.state();
  state.authenticated = true;
  state.emailVerified = true;
  state.journey = example();
  state.journey.step = 1;
  page.route("identidad");
  const province = page.window.document.getElementById(
    "field-locals.0.provinceId",
  ) as HTMLSelectElement;
  province.value = "02";
  page.flow.change(province);
  assert.equal(state.journey.locals[0].provinceId, "02");
  assert.equal(state.journey.locals[0].cantonId, "");
  assert.equal(state.journey.locals[0].parishId, "");
  assert.equal(state.journey.locals[0].point, null);
  const cantons = page.window.document.getElementById(
    "field-locals.0.cantonId",
  ) as HTMLSelectElement;
  assert.ok(
    Array.from(cantons.options)
      .filter((option) => option.value)
      .every((option) => option.value.startsWith("02")),
  );
  const invalid = {
    ...state.journey.locals[0],
    cantonId: "0101",
    parishId: "010150",
  };
  assert.ok(validateLocal(invalid).cantonId);
  assert.ok(validateLocal(invalid).parishId);
});

test("coordinate entry preserves zero and rejects empty or out of range coordinates", () => {
  assert.deepEqual(coordinatePoint("0", "0"), { lat: 0, lng: 0 });
  assert.deepEqual(coordinatePoint("-2.9", "-79"), { lat: -2.9, lng: -79 });
  for (const [lat, lng] of [
    ["", "0"],
    ["0", ""],
    ["91", "0"],
    ["0", "-181"],
    ["Infinity", "0"],
    ["texto", "0"],
  ])
    assert.equal(coordinatePoint(lat, lng), null);
});

test("changing canton loads only matching parish options from the service", async (t) => {
  const page = setup(t);
  const state = page.state();
  state.authenticated = true;
  state.journey = example();
  state.journey.step = 1;
  page.route("identidad");
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const path = new URL(url).pathname;
    if (path === "/api/ubicaciones/provincias")
      return Response.json([{ id: 71, nombre: "Azuay" }]);
    if (path.endsWith("/71/cantones"))
      return Response.json([{ id: 608, nombre: "Cuenca" }]);
    if (path.endsWith("/608/parroquias"))
      return Response.json([
        { id: 808, nombre: "Huayna Cápac" },
        { id: 909, nombre: "El Valle" },
      ]);
    throw Error("Unexpected request " + path);
  });
  const canton = page.window.document.querySelector<HTMLSelectElement>(
    '[name="locals.0.cantonId"]',
  )!;
  page.flow.change(canton);
  await loadLocationCatalog(state.journey.locals[0]);
  const parish = page.window.document.querySelector<HTMLSelectElement>(
    '[name="locals.0.parishId"]',
  )!;
  assert.equal(parish.disabled, false);
  assert.deepEqual(
    Array.from(parish.options, (option) => option.value).filter(Boolean),
    ["010107", "010170"],
  );
});

test("the real map confirms entered coordinates and has no fixed example points", (t) => {
  const page = setup(t);
  const state = page.state();
  state.authenticated = true;
  state.emailVerified = true;
  state.journey = example();
  state.journey.step = 1;
  page.route("identidad");
  const trigger = page.window.document.querySelector<HTMLButtonElement>(
    '[data-action="flow-map"]',
  )!;
  page.flow.actions["flow-map"](trigger);
  const doc = page.window.document;
  assert.ok(doc.querySelector("[data-location-map]"));
  assert.equal(doc.querySelector('[data-action="flow-map-point"]'), null);
  const lat = doc.getElementById("location-latitude") as HTMLInputElement;
  const lng = doc.getElementById("location-longitude") as HTMLInputElement;
  lat.value = "-0.18";
  lng.value = "-78.47";
  lat.dispatchEvent(new page.window.Event("input", { bubbles: true }));
  (doc.getElementById("location-confirm") as HTMLButtonElement).click();
  assert.deepEqual(state.journey.locals[0].point, { lat: -0.18, lng: -78.47 });
  assert.equal(doc.querySelector("[data-location-map]"), null);
});
