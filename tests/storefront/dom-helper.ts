// Aísla el DOM de cada prueba y facilita completar formularios con datos de ejemplo.

import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { TestContext } from "node:test";
import { formField } from "../../src/storefront/ui/dom.ts";
import {
  createAccountController,
  createJourneyController,
  createRuntime,
} from "./api.ts";
function setup(t: TestContext) {
  const template = fs.readFileSync(
    path.join(import.meta.dirname, "template.html"),
    "utf8",
  );
  const dom = new JSDOM(template, { url: "https://demo.test/" });
  const { window } = dom;
  const originals = new Map<string, PropertyDescriptor | undefined>();
  for (const name of [
    "window",
    "document",
    "location",
    "navigator",
    "HTMLElement",
    "Element",
    "HTMLInputElement",
    "HTMLSelectElement",
    "HTMLTextAreaElement",
    "HTMLFormElement",
    "HTMLButtonElement",
    "FormData",
    "Option",
  ]) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value: name === "window" ? window : window[name],
    });
  }
  originals.set(
    "requestAnimationFrame",
    Object.getOwnPropertyDescriptor(globalThis, "requestAnimationFrame"),
  );
  globalThis.requestAnimationFrame = (callback) => {
    callback(0);
    return 0;
  };
  window.scrollTo = () => {};
  window.HTMLElement.prototype.scrollIntoView = () => {};
  const dialog = window.document.querySelector<HTMLDialogElement>("#dialog");
  assert.ok(dialog);
  dialog.showModal = () => dialog.setAttribute("open", "");
  dialog.close = () => dialog.removeAttribute("open");
  const runtime = createRuntime();
  runtime.toast = () => {};
  const flow = createJourneyController(runtime);
  const account = createAccountController(runtime);
  runtime.connect({
    before: flow.before,
    openOTP: account.openOTP,
    otpReady: account.otpReady,
  });
  // Se restauran los globales para evitar dependencias entre pruebas.
  t.after(() => {
    runtime.dispose();
    window.close();
    for (const [key, value] of originals) {
      if (value) Object.defineProperty(globalThis, key, value);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  function route(page: string) {
    window.history.replaceState(null, "", "#" + page);
    runtime.render({ focus: false });
  }
  return { window, runtime, flow, account, route, state: runtime.state };
}
function fill(form: HTMLFormElement, values: Record<string, string | boolean>) {
  for (const [name, value] of Object.entries(values)) {
    const field = formField(form, name);
    if (typeof value === "boolean") {
      assert.ok(field instanceof HTMLInputElement);
      field.checked = value;
    } else field.value = value;
  }
}
export { fill, setup };
