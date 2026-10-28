// Verifica los documentos locales y el contacto sin alterar consentimientos ni borradores.

import assert from "node:assert/strict";
import test from "node:test";
import { bindEvents, createControllers } from "./api.ts";
import { setup } from "./dom-helper.ts";

test("registration opens local legal documents in another tab without accepting consent or losing the draft", (t) => {
  const page = setup(t);
  const controllers = createControllers(page.runtime);
  bindEvents(
    page.runtime,
    controllers.flow,
    controllers.actions,
    controllers.forms,
  );
  page.state().registration.email = "borrador@example.com";
  page.route("registro");
  const doc = page.window.document;
  for (const [label, path] of [
    ["Términos y Condiciones", "terminos"],
    ["Política de Privacidad", "datos-personales"],
  ]) {
    const link = doc.querySelector<HTMLAnchorElement>(
      `#consent a[href="/${path}"]`,
    );
    assert.ok(link);
    assert.equal(link.textContent, label);
    assert.equal(link.target, "_blank");
    assert.match(link.rel, /noopener/);
    assert.equal(link.hasAttribute("data-action"), false);
    const click = new page.window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });
    link.dispatchEvent(click);
    assert.equal(click.defaultPrevented, false);
  }
  assert.equal(doc.querySelector<HTMLDialogElement>("#dialog")!.open, false);
  assert.equal(
    doc.querySelector<HTMLInputElement>('[name="termsAccepted"]')!.checked,
    false,
  );
  assert.equal(
    doc.querySelector<HTMLInputElement>('[name="privacyAccepted"]')!.checked,
    false,
  );
  assert.equal(
    doc.querySelector<HTMLInputElement>('[name="email"]')!.value,
    "borrador@example.com",
  );
  assert.equal(page.window.location.hash, "#registro");
});

test("the footer keeps legal destinations while contact remains in the navbar", (t) => {
  const page = setup(t);
  const controllers = createControllers(page.runtime);
  bindEvents(
    page.runtime,
    controllers.flow,
    controllers.actions,
    controllers.forms,
  );
  page.route("web");
  const before = JSON.stringify(page.state());
  assert.ok(page.window.document.querySelector("footer.public-footer"));
  const information = page.window.document.querySelector(".public-info-links")!;
  for (const [label, path] of [
    ["Mis Datos Personales", "datos-personales"],
    ["Términos y Condiciones", "terminos"],
    ["Eliminación de Cuenta", "eliminacion-cuenta"],
    ["Acerca de", "acerca-de"],
  ]) {
    const link = information.querySelector<HTMLAnchorElement>(
      `a[href="/${path}"]`,
    );
    assert.ok(link);
    assert.equal(link.textContent, label);
    assert.equal(link.target, "");
    assert.equal(link.hasAttribute("data-action"), false);
    assert.equal(link.hasAttribute("data-section"), false);
  }
  assert.equal(information.querySelector('[data-section="contacto"]'), null);
  const contact = page.window.document.querySelector<HTMLAnchorElement>(
    '.public-nav [data-section="contacto"]',
  )!;
  assert.ok(contact);
  assert.equal(
    contact.previousElementSibling?.getAttribute("href"),
    "/acerca-de",
  );
  contact.click();
  assert.equal(
    page.window.document.getElementById("contacto")!.tagName,
    "SECTION",
  );
  assert.equal(page.window.document.activeElement?.id, "web-contact-title");
  assert.equal(contact.parentElement?.className, "info-about-contact");
  assert.match(
    page.window.document.querySelector(".landing-page")!.textContent!,
    /©/,
  );
  assert.equal(JSON.stringify(page.state()), before);
});
