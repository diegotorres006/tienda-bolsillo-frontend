// Comprueba el contacto público, sus enlaces y la preparación explícita del correo.

import assert from "node:assert/strict";
import test from "node:test";
import type { TestContext } from "node:test";
import { bindEvents, createControllers } from "./api.ts";
import { setup } from "./dom-helper.ts";

function contactPage(t: TestContext) {
  const page = setup(t);
  const controllers = createControllers(page.runtime);
  bindEvents(
    page.runtime,
    controllers.flow,
    controllers.actions,
    controllers.forms,
  );
  page.route("web");
  page.window.document
    .querySelector<HTMLAnchorElement>('.public-nav [data-section="contacto"]')!
    .click();
  return { ...page, controllers };
}

const example = {
  interest: "Planes & locales",
  businessName: "Comercio de ejemplo",
  fullName: "Persona de prueba",
  email: "equipo@example.com",
  phone: "+593 99 963 7167",
};

function complete(form: HTMLFormElement, values = example) {
  for (const [name, value] of Object.entries(values)) {
    const input = form.elements.namedItem(name) as HTMLInputElement;
    input.value = value;
    const event = form.ownerDocument.createEvent("Event");
    event.initEvent("input", true, false);
    input.dispatchEvent(event);
  }
}

test("contact navigation focuses the visible form with five labeled fields and fixed WhatsApp", (t) => {
  const { window } = contactPage(t);
  const doc = window.document;
  const form = doc.querySelector<HTMLFormElement>("#public-contact-form");
  assert.ok(form);
  assert.equal(doc.getElementById("contacto")!.tagName, "SECTION");
  assert.equal(doc.getElementById("contacto")!.hidden, false);
  assert.equal(doc.activeElement?.id, "web-contact-title");
  assert.deepEqual(
    [...form.querySelectorAll("input")].map((input) => input.name),
    Object.keys(example),
  );
  for (const input of form.querySelectorAll("input")) {
    assert.ok(doc.querySelector(`label[for="${input.id}"]`));
    assert.equal(input.required, true);
    assert.ok(input.maxLength > 0);
  }
  assert.equal(
    form.querySelector('button[type="submit"]')!.textContent,
    "Enviar mensaje",
  );
  assert.ok(doc.querySelector('a[href="https://wa.me/593999637167"]'));
  assert.equal(doc.querySelectorAll(".app-store-soon").length, 0);
  assert.equal(doc.querySelectorAll(".app-stores a").length, 1);
  assert.match(doc.querySelector(".app-stores")!.textContent!, /Google Play/);
  assert.match(
    doc.querySelector(".app-store-coming")!.textContent!,
    /Próximamente/,
  );
  assert.equal(
    doc.querySelector<HTMLDivElement>("#public-contact-result")!.hidden,
    true,
  );
});

test("blank, malformed and oversized contact data cannot prepare an email", async (t) => {
  const { window, controllers } = contactPage(t);
  const form = window.document.querySelector<HTMLFormElement>(
    "#public-contact-form",
  )!;
  const submit = controllers.forms["public-contact-form"];
  assert.ok(submit);
  for (const values of [
    { ...example, interest: "   " },
    { ...example, email: "correo-invalido" },
    { ...example, phone: "----" },
    { ...example, interest: "a".repeat(151) },
  ]) {
    complete(form, values);
    await submit(form, null);
    assert.equal(
      window.document.querySelector<HTMLElement>("#public-contact-result")!
        .hidden,
      true,
    );
    const invalid = form.querySelector<HTMLInputElement>(
      '[aria-invalid="true"]',
    )!;
    assert.ok(invalid);
    const message = window.document.getElementById(
      invalid.getAttribute("aria-describedby")!,
    )!;
    assert.equal(message.hidden, false);
    assert.equal(message.textContent, invalid.validationMessage);
    complete(form);
    assert.equal(message.hidden, true);
    assert.equal(message.textContent, "");
    assert.equal(invalid.hasAttribute("aria-invalid"), false);
  }
});

test("valid contact data prepares an encoded email without sending or changing the business", async (t) => {
  const { window, controllers, state } = contactPage(t);
  const before = JSON.stringify(state().journey);
  const form = window.document.querySelector<HTMLFormElement>(
    "#public-contact-form",
  )!;
  complete(form, {
    ...example,
    interest: "Planes & bcc=intruso@example.com",
    businessName: "<img src=x>",
  });
  await controllers.forms["public-contact-form"](form, null);
  const result = window.document.querySelector<HTMLElement>(
    "#public-contact-result",
  )!;
  assert.equal(result.hidden, false);
  assert.doesNotMatch(result.textContent!, /enviado con éxito/i);
  const link = result.querySelector<HTMLAnchorElement>("a")!;
  const url = new URL(link.href);
  assert.equal(url.protocol, "mailto:");
  assert.equal(url.pathname, "marketing@tiendabolsillo.com");
  assert.equal(
    url.searchParams.get("subject"),
    "Planes & bcc=intruso@example.com",
  );
  assert.equal(url.searchParams.has("bcc"), false);
  assert.match(url.searchParams.get("body")!, /<img src=x>/);
  assert.match(url.searchParams.get("body")!, /equipo@example.com/);
  assert.equal(window.document.activeElement?.id, link.id);
  assert.equal(JSON.stringify(state().journey), before);
  assert.equal(window.location.hash, "#web");
});

test("contact draft survives a home redraw, stays escaped and is cleared by reset", (t) => {
  const { window, state, runtime, route } = contactPage(t);
  const form = window.document.querySelector<HTMLFormElement>(
    "#public-contact-form",
  )!;
  complete(form, {
    ...example,
    businessName: '\"><img src=x onerror=alert(1)>',
  });
  runtime.render({ focus: false });
  assert.equal(window.document.getElementById("contacto")!.hidden, false);
  const input = window.document.querySelector<HTMLInputElement>(
    "#contact-businessName",
  )!;
  assert.equal(input.value, '\"><img src=x onerror=alert(1)>');
  assert.equal(window.document.querySelector("#public-contact-form img"), null);
  runtime.reset();
  route("web");
  assert.equal(
    window.document.querySelector<HTMLInputElement>("#contact-businessName")!
      .value,
    "",
  );
  assert.ok(
    Object.values(state().publicContactDraft).every((value) => value === ""),
  );
});
