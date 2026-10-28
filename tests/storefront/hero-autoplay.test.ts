import assert from "node:assert/strict";
import test from "node:test";
import type { TestContext } from "node:test";
import { bindEvents, createControllers } from "./api.ts";
import { setup } from "./dom-helper.ts";

function hero(t: TestContext, reduced = false) {
  const page = setup(t);
  page.route("web");
  const doc = page.window.document;
  Object.defineProperty(doc, "hidden", { configurable: true, value: false });
  const motion = Object.assign(new page.window.EventTarget(), {
    matches: reduced,
  });
  Object.defineProperty(page.window, "matchMedia", { value: () => motion });
  let tick = () => {};
  t.mock.method(
    page.window,
    "setInterval",
    (callback: () => void, delay: number) => {
      assert.equal(delay, 2000);
      tick = callback;
      return 42;
    },
  );
  const clear = t.mock.method(page.window, "clearInterval", () => {});
  const lifecycle = new page.window.AbortController();
  t.after(() => lifecycle.abort());
  const runtime = { ...page.runtime, signal: lifecycle.signal };
  const controllers = createControllers(runtime);
  bindEvents(
    runtime,
    controllers.flow,
    controllers.actions,
    controllers.forms,
    lifecycle.signal,
  );
  const position = () =>
    [...doc.querySelectorAll<HTMLElement>("[data-hero-slide]")].findIndex(
      (slide) => !slide.hidden,
    );
  return {
    ...page,
    doc,
    motion,
    clear,
    lifecycle,
    controllers,
    position,
    tick: () => tick(),
  };
}

test("hero rotates every two seconds, wraps and preserves the form and focus", (t) => {
  const page = hero(t);
  const input = page.doc.querySelector<HTMLInputElement>(
    "#contact-businessName",
  )!;
  input.value = "Mi comercio";
  input.dispatchEvent(new page.window.Event("input", { bubbles: true }));
  input.focus();
  const before = JSON.stringify(page.state());
  assert.equal(page.position(), 0);
  for (const index of [1, 2, 0]) {
    page.tick();
    assert.equal(page.position(), index);
    for (const slide of page.doc.querySelectorAll<HTMLElement>(
      "[data-hero-slide]",
    )) {
      assert.equal(slide.getAttribute("aria-hidden"), String(slide.hidden));
      assert.equal(slide.hasAttribute("inert"), slide.hidden);
    }
    assert.equal(
      page.doc.querySelectorAll("[data-hero-slide]:not([hidden])").length,
      1,
    );
    assert.equal(
      page.doc
        .querySelector(".hero-progress.is-active")!
        .getAttribute("data-hero-indicator"),
      String(index),
    );
    assert.equal(
      page.doc.getElementById("hero-position")!.textContent,
      `${index + 1} de 3`,
    );
    assert.equal(page.doc.activeElement, input);
    assert.equal(input.value, "Mi comercio");
  }
  assert.equal(JSON.stringify(page.state()), before);
});

test("optional image selection updates its accessible state and rejects invalid indices", (t) => {
  const page = hero(t);
  const selector =
    page.doc.querySelector<HTMLButtonElement>('[data-slide="2"]')!;
  selector.click();
  assert.equal(page.position(), 2);
  assert.equal(selector.getAttribute("aria-pressed"), "true");
  assert.equal(
    page.doc.querySelectorAll('.hero-progress[aria-pressed="true"]').length,
    1,
  );
  const invalid = page.doc.createElement("button");
  for (const value of ["invalid", "-1", "1.5", "10"]) {
    invalid.dataset.slide = value;
    page.controllers.actions["landing-hero-select"](invalid);
    assert.equal(page.position(), 2);
  }
});

test("rotation waits while the image has focus, hover, or the tab is hidden without a pause button", (t) => {
  const page = hero(t);
  assert.equal(page.doc.getElementById("hero-playback"), null);
  page.tick();
  assert.equal(page.position(), 1);
  const slide = page.doc.querySelector<HTMLAnchorElement>(
    "[data-hero-slide]:not([hidden])",
  )!;
  slide.focus();
  page.tick();
  assert.equal(page.position(), 1);
  slide.blur();
  const hover = t.mock.method(
    page.doc.querySelector(".hero-photo")!,
    "matches",
    () => true,
  );
  page.tick();
  assert.equal(page.position(), 1);
  hover.mock.restore();
  Object.defineProperty(page.doc, "hidden", {
    configurable: true,
    value: true,
  });
  page.tick();
  assert.equal(page.position(), 1);
  Object.defineProperty(page.doc, "hidden", {
    configurable: true,
    value: false,
  });
  page.tick();
  assert.equal(page.position(), 2);
  page.route("registro");
  page.tick();
  assert.equal(page.window.location.hash, "#registro");
  page.route("web");
  page.tick();
  assert.equal(page.position(), 1);
});

test("reduced motion stops automatic rotation and still permits selecting an image", (t) => {
  const page = hero(t, true);
  page.tick();
  assert.equal(page.position(), 0);
  const image = page.doc.querySelector<HTMLButtonElement>('[data-slide="1"]')!;
  image.click();
  page.tick();
  assert.equal(page.position(), 1);
  image.blur();
  const resume = new page.window.Event("change");
  Object.defineProperty(resume, "matches", { value: false });
  page.motion.dispatchEvent(resume);
  page.tick();
  assert.equal(page.position(), 2);
});

test("unmount clears the hero timer and late callbacks cannot change the page", (t) => {
  const page = hero(t);
  page.tick();
  assert.equal(page.position(), 1);
  page.lifecycle.abort();
  assert.equal(page.clear.mock.callCount(), 1);
  assert.deepEqual(page.clear.mock.calls[0].arguments, [42]);
  page.tick();
  assert.equal(page.position(), 1);
});
