import assert from "node:assert/strict";
import test from "node:test";
import type { TestContext } from "node:test";
import { bindEvents, createControllers } from "./api.ts";
import { setup } from "./dom-helper.ts";

function landing(t: TestContext) {
  const page = setup(t);
  const controllers = createControllers(page.runtime);
  bindEvents(
    page.runtime,
    controllers.flow,
    controllers.actions,
    controllers.forms,
  );
  page.route("web");
  return { ...page, controllers };
}

test("the banner omits the RUC restriction and leads directly to registration and prices", (t) => {
  const { window } = landing(t);
  const doc = window.document;
  const banner = doc.querySelector(".web-hero")!;
  assert.ok(
    banner.querySelector(
      ".hero-layout > .hero-copy-container > .web-hero-copy",
    ),
  );
  assert.ok(banner.querySelector(".hero-carousel .hero-photo"));
  assert.equal(banner.querySelector(".hero-photo h1"), null);
  assert.ok(
    banner.querySelector(".hero-carousel-controls .hero-floating-dots"),
  );
  assert.equal(banner.querySelector(".hero-photo .hero-floating-dots"), null);
  assert.equal(banner.querySelector(".hero-note"), null);
  assert.doesNotMatch(
    banner.textContent!,
    /Para comercios con RUC|local físico y stock disponible/,
  );
  assert.equal(
    banner.querySelector('.actions a[href="#registro"]')!.textContent,
    "Crear mi negocio",
  );
  assert.equal(
    banner.querySelector('.actions a[data-section="descargar-app"]')!
      .textContent,
    "Descarga la app",
  );
  assert.equal(banner.nextElementSibling?.id, "precios");
  assert.equal(doc.getElementById("mi-negocio"), null);
});

test("Free precedes one Premium card containing every period without pricing controls", (t) => {
  const { window, controllers, state } = landing(t);
  const doc = window.document;
  const before = JSON.stringify(state().journey);
  const cards = [
    ...doc.querySelectorAll<HTMLElement>(".public-pricing > .public-plan"),
  ];
  assert.deepEqual(
    cards.map((card) => card.dataset.planId),
    ["free", "premium"],
  );
  assert.ok(cards.every((card) => !card.hidden));
  assert.deepEqual(
    [...doc.querySelectorAll(".public-pricing .public-price")].map(
      (price) => price.textContent,
    ),
    [
      "$0 durante 45 días",
      "$39.99 / año",
      "$24.99 / seis meses",
      "$4.99 / mes + IVA",
    ],
  );
  assert.match(cards[0].textContent!, /45 días/);
  for (const card of cards)
    assert.equal(
      card.querySelector("a.button")!.getAttribute("href"),
      "#registro",
    );
  assert.equal(
    doc.querySelector(
      '.public-billing, .public-pricing-carousel, [data-action="landing-billing"], [data-action="landing-slide"]',
    ),
    null,
  );
  assert.equal(controllers.actions["landing-billing"], undefined);
  assert.equal(controllers.actions["landing-slide"], undefined);
  assert.equal(JSON.stringify(state().journey), before);
});

test("public cards follow catalog amounts, Free duration and enabled plans", (t) => {
  const { window, state, route } = landing(t);
  const doc = window.document;
  const catalog = state().journey.catalog;
  catalog.launchEnabled = false;
  catalog.freeDays = 60;
  catalog.plans.find((plan) => plan.id === "premium-mensual")!.normal = 1234;
  catalog.plans.find((plan) => plan.id === "premium-semestral")!.enabled =
    false;
  route("web");
  assert.match(
    doc.querySelector('[data-plan-id="premium-mensual"] .public-price')!
      .textContent!,
    /\$12\.34/,
  );
  assert.match(doc.querySelector(".public-plan-free")!.textContent!, /60 días/);
  assert.equal(doc.querySelector('[data-plan-id="premium-semestral"]'), null);
  assert.equal(doc.querySelector(".public-plan-offer"), null);
  catalog.plans.forEach((plan) => {
    plan.enabled = false;
  });
  route("web");
  assert.equal(doc.querySelectorAll(".public-plan").length, 1);
  assert.ok(doc.querySelector(".public-plan-free"));
  assert.equal(doc.querySelector(".public-compare"), null);
  catalog.freeEnabled = false;
  route("web");
  assert.equal(doc.querySelector(".public-plan"), null);
  assert.ok(doc.querySelector(".public-pricing-empty"));
});

test("catalog names and benefit text remain escaped", (t) => {
  const { window, state, route } = landing(t);
  const catalog = state().journey.catalog;
  catalog.benefits = "<img src=x onerror=alert(1)>\nSoporte VIP";
  catalog.freeName = "<img src=x>";
  route("web");
  assert.equal(
    window.document.querySelector(".public-pricing img, .public-compare img"),
    null,
  );
  assert.match(
    window.document.querySelector(".public-plan-premium")!.textContent!,
    /<img src=x onerror=alert\(1\)>/,
  );
  assert.match(
    window.document.querySelector(".public-plan-free")!.textContent!,
    /<img src=x>/,
  );
});

test("comparison includes every visible plan and follows catalog changes", (t) => {
  const { window, state, route } = landing(t);
  const doc = window.document;
  const comparison = doc.querySelector<HTMLDetailsElement>(".public-compare")!;
  assert.equal(comparison.open, false);
  comparison.querySelector("summary")!.click();
  assert.equal(comparison.open, true);
  assert.equal(comparison.querySelectorAll('thead th[scope="col"]').length, 5);
  assert.deepEqual(
    [...comparison.querySelectorAll("tbody tr:first-child td")].map(
      (cell) => cell.textContent,
    ),
    ["$0", "$39.99 + IVA", "$24.99 + IVA", "$4.99 + IVA"],
  );
  assert.match(comparison.textContent!, /12 meses/);
  assert.match(comparison.textContent!, /6 meses/);
  assert.match(comparison.textContent!, /1 mes/);
  assert.match(comparison.textContent!, /Soporte ChatBot/);
  assert.match(comparison.textContent!, /Función Avanzada PRO/);
  const catalog = state().journey.catalog;
  catalog.launchEnabled = false;
  catalog.freeDays = 60;
  catalog.benefits = "Beneficio actualizado";
  route("web");
  assert.match(doc.querySelector(".public-compare")!.textContent!, /\$119\.88/);
  assert.match(doc.querySelector(".public-compare")!.textContent!, /60 días/);
  assert.match(
    doc.querySelector(".public-compare")!.textContent!,
    /Beneficio actualizado/,
  );
  assert.doesNotMatch(
    doc.querySelector(".public-compare")!.textContent!,
    /KPI Crecer en Ventas/,
  );
  catalog.freeEnabled = false;
  route("web");
  assert.equal(doc.querySelector(".public-plan-free"), null);
  assert.equal(doc.querySelector(".public-compare"), null);
});

test("app section links to Google Play and announces App Store without a dead download link", (t) => {
  const { window } = landing(t);
  const app = window.document.getElementById("descargar-app")!;
  assert.equal(
    app.querySelector("h2")!.textContent,
    "Descarga Tienda Bolsillo",
  );
  assert.equal(app.querySelectorAll(".app-store-badge").length, 2);
  assert.match(
    app.querySelector(".app-store-badge")!.textContent!,
    /Google Play/,
  );
  const store = app.querySelector<HTMLAnchorElement>("a.app-store-badge")!;
  assert.equal(store.href, "https://play.google.com/store/apps");
  assert.equal(store.target, "_blank");
  assert.equal(store.rel, "noopener noreferrer");
  assert.equal(app.querySelectorAll("a, button").length, 1);
  const upcoming = app.querySelector(".app-store-coming")!;
  assert.match(upcoming.textContent!, /Próximamente\s*App Store/);
  assert.equal(upcoming.querySelector("a, button, [tabindex]"), null);
  assert.equal(upcoming.hasAttribute("href"), false);
  assert.equal(
    upcoming.querySelector("svg")!.getAttribute("aria-hidden"),
    "true",
  );
  assert.ok(app.querySelector(".app-phone svg.app-phone-frame"));
  assert.ok(app.querySelector(".app-phone .app-phone-logo"));
});

test("navigation reaches visible contact and home sections without changing the business", (t) => {
  const { window, state } = landing(t);
  const doc = window.document;
  const before = JSON.stringify(state());
  const contact = doc.getElementById("contacto")!;
  assert.equal(contact.tagName, "SECTION");
  assert.equal(contact.hidden, false);
  assert.equal(contact.closest("details"), null);
  assert.ok(contact.querySelector("#public-contact-form"));
  const topContact = doc.querySelector(
    '.public-header [data-section="contacto"]',
  )!;
  assert.equal(
    topContact.previousElementSibling?.getAttribute("href"),
    "/acerca-de",
  );
  assert.ok(doc.querySelector('.public-nav a[href="#registro"]'));
  for (const [section, heading] of [
    ["precios", "web-plans-title"],
    ["descargar-app", "web-app-title"],
    ["main-content", "web-title"],
    ["contacto", "web-contact-title"],
  ]) {
    doc.querySelector<HTMLElement>(`[data-section="${section}"]`)!.click();
    assert.equal(doc.activeElement?.id, heading);
    assert.equal(window.location.hash, "#web");
  }
  assert.equal(JSON.stringify(state()), before);
});

test("back to top returns focus to the hero", (t) => {
  const { window, state } = landing(t);
  const doc = window.document;
  const before = JSON.stringify(state());
  const button = doc.querySelector<HTMLButtonElement>(".back-to-top")!;
  assert.equal(button.getAttribute("aria-label"), "Volver arriba");
  assert.ok(button.querySelector("svg"));
  button.click();
  assert.equal(doc.activeElement?.id, "web-title");
  assert.equal(JSON.stringify(state()), before);
});

test("mobile menu closes after choosing a section, outside click or Escape", (t) => {
  const { window } = landing(t);
  const doc = window.document;
  const menu = doc.querySelector<HTMLDetailsElement>(".mobile-menu")!;
  const toggle = menu.querySelector("summary")!;
  assert.equal(toggle.getAttribute("aria-label"), "Menú principal");
  assert.ok(toggle.querySelector(".menu-open-icon svg"));
  assert.ok(toggle.querySelector(".menu-close-icon svg"));
  toggle.click();
  assert.equal(menu.open, true);
  menu.querySelector<HTMLAnchorElement>('[data-section="precios"]')!.click();
  assert.equal(menu.open, false);
  assert.equal(doc.activeElement?.id, "web-plans-title");
  toggle.click();
  menu.dispatchEvent(
    new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  assert.equal(menu.open, false);
  assert.equal(doc.activeElement, toggle);
  toggle.click();
  doc.getElementById("web-title")!.click();
  assert.equal(menu.open, false);
});

test("the public navbar offers registration and C panel without business sign-in", (t) => {
  const { window } = landing(t);
  const doc = window.document;
  assert.equal(
    doc.querySelector('a[href="#cpanel"], a[href^="/dashboard"]'),
    null,
  );
  assert.doesNotMatch(
    doc.querySelector(".landing-page")!.textContent!,
    /cpanel\.demo/i,
  );
  assert.equal(doc.querySelector('.public-header a[href="#acceso"]'), null);
  assert.doesNotMatch(
    doc.querySelector(".public-header")!.textContent!,
    /Iniciar sesión/i,
  );
  for (const business of doc.querySelectorAll(
    ".public-header .public-nav > a:first-child",
  )) {
    assert.equal(business.textContent, "Mi Negocio");
    assert.equal(business.getAttribute("href"), "#registro");
  }
  const admin = doc.querySelector<HTMLAnchorElement>(
    ".header-actions > .admin-access",
  )!;
  assert.equal(admin.getAttribute("href"), "/login");
  assert.equal(admin.parentElement!.children.length, 1);
  assert.equal(admin.getAttribute("aria-label"), "Abrir C panel");
  assert.equal(admin.textContent, "C panel");
  assert.equal(admin.querySelector("svg"), null);
  assert.equal(admin.tabIndex, 0);
  const mobileAdmin = doc.querySelector(".mobile-menu .admin-access")!;
  assert.equal(mobileAdmin.getAttribute("href"), "/login");
  assert.equal(mobileAdmin.textContent, "C panel");
  assert.equal(mobileAdmin.querySelector("svg"), null);
  assert.equal(mobileAdmin.parentElement!.children.length, 1);
  const information = doc.querySelector(".public-info-links")!;
  const footer = doc.querySelector("footer.public-footer")!;
  assert.ok(footer.contains(information));
  assert.equal(
    footer.querySelector(".footer-email")!.getAttribute("href"),
    "mailto:marketing@tiendabolsillo.com",
  );
  assert.match(
    footer.textContent!,
    /© \d{4} Tienda Bolsillo — Todos los derechos reservados\./,
  );
  assert.equal(information.querySelector('[data-section="contacto"]'), null);
  assert.equal(information.querySelectorAll("a").length, 4);
  for (const path of [
    "datos-personales",
    "terminos",
    "eliminacion-cuenta",
    "acerca-de",
  ])
    assert.ok(information.querySelector(`a[href="/${path}"]`));
});
