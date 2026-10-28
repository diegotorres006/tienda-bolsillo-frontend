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

test("the banner opens registration and the app section while prices follow the hero", (t) => {
  const { window } = landing(t);
  const doc = window.document;
  assert.equal(
    doc.querySelector(".public-nav a")?.getAttribute("href"),
    "#registro",
  );
  assert.equal(doc.getElementById("mi-negocio"), null);
  assert.equal(
    doc.querySelector(".web-hero")?.nextElementSibling?.id,
    "precios",
  );
  const download = doc.querySelector<HTMLAnchorElement>(".hero-secondary")!;
  assert.equal(download.textContent, "Descarga la app");
  download.click();
  assert.equal(doc.activeElement?.id, "web-app-title");
});

test("the image-only banner has automatic playback and each activity opens registration", (t) => {
  const { window, controllers } = landing(t);
  const doc = window.document;
  const slides = [
    ...doc.querySelectorAll<HTMLAnchorElement>("[data-hero-slide]"),
  ];
  assert.equal(slides.length, 3);
  assert.deepEqual(
    slides.map((slide) => slide.querySelector("img")!.getAttribute("src")),
    ["/storefront/portada-comercio.jpg", "/1.png", "/3.jpg"],
  );
  for (const slide of slides) {
    assert.equal(slide.getAttribute("href"), "#registro");
    assert.ok(slide.querySelector("img")!.alt.length > 10);
    assert.equal(slide.textContent!.trim(), "");
  }
  assert.equal(
    doc.querySelector(".web-hero-copy .actions a")!.textContent,
    "Crear mi negocio",
  );
  assert.equal(slides.filter((slide) => !slide.hidden).length, 1);
  assert.equal(doc.getElementById("hero-next"), null);
  assert.equal(doc.getElementById("hero-previous"), null);
  assert.equal(doc.getElementById("hero-playback"), null);
  assert.equal(
    doc.querySelector(
      '.hero-nav-arrow, [data-action="landing-hero-prev"], [data-action="landing-hero-next"]',
    ),
    null,
  );
  assert.equal(controllers.actions["landing-hero-prev"], undefined);
  assert.equal(controllers.actions["landing-hero-next"], undefined);
  assert.equal(
    doc.getElementById("hero-position")!.getAttribute("aria-live"),
    "off",
  );
});

test("Free comes before one Premium card with annual, semiannual and monthly rates", (t) => {
  const { window } = landing(t);
  const doc = window.document;
  assert.deepEqual(
    [...doc.querySelectorAll<HTMLElement>(".public-plan")].map(
      (card) => card.dataset.planId,
    ),
    ["free", "premium"],
  );
  assert.equal(doc.querySelectorAll(".public-plan:not([hidden])").length, 2);
  assert.deepEqual(
    [...doc.querySelectorAll<HTMLElement>(".public-plan-rate")].map(
      (rate) => rate.dataset.planId,
    ),
    ["premium-anual", "premium-semestral", "premium-mensual"],
  );
  assert.equal(
    doc.querySelector('.public-billing, [data-action="landing-slide"]'),
    null,
  );
});

test("the grouped Premium card shows the requested copy, periods, popularity and shared benefits", (t) => {
  const { window } = landing(t);
  for (const card of window.document.querySelectorAll(".public-plan-premium")) {
    const title = card.querySelector("h3")!;
    assert.equal(title.className, "plan-ribbon");
    assert.equal(title.textContent, "Premium");
    assert.equal(card.querySelectorAll("h3").length, 1);
    assert.match(
      card.querySelector(".public-plan-description")!.textContent!,
      /El plan completo para crecer/,
    );
    assert.match(
      card.querySelector(".public-price")!.textContent!,
      /^\$39\.99 \/ año$/,
    );
    assert.equal(card.querySelector(".public-price-period"), null);
    assert.equal(card.querySelectorAll(".public-benefits").length, 1);
    assert.equal(card.querySelector(".public-regular"), null);
    assert.equal(card.querySelectorAll(".public-popular").length, 1);
    const popular = card.querySelector(
      '[data-plan-id="premium-semestral"] .public-popular',
    )!;
    assert.equal(popular.textContent, "Más popular");
    assert.equal(
      popular.querySelector("svg")!.getAttribute("aria-hidden"),
      "true",
    );
    assert.ok(
      popular.querySelector("svg path")!.getAttribute("d")!.length > 20,
    );
    assert.doesNotMatch(card.textContent!, /⭐|★|☆/);
    assert.deepEqual(
      [...card.querySelectorAll(".public-benefits li span")].map(
        (item) => item.textContent,
      ),
      ["Función Avanzada PRO", "KPI Crecer en Ventas", "Soporte VIP"],
    );
    assert.doesNotMatch(card.textContent!, /aprobación documental/);
  }
});

test("comparison has a centered label, one application row and amount without duration", (t) => {
  const { window } = landing(t);
  const comparison = window.document.querySelector(".public-compare")!;
  assert.equal(comparison.querySelector("summary")!.textContent, "Compara");
  const rows = [...comparison.querySelectorAll("tbody tr")];
  assert.equal(
    rows.filter((row) => row.querySelector("th")!.textContent === "Aplicación")
      .length,
    1,
  );
  assert.equal(rows[0].querySelectorAll("td")[1].textContent, "$39.99 + IVA");
  assert.equal(rows[0].querySelector("br"), null);
});

test("contact is visible on arrival and keeps its draft when redrawing the home", (t) => {
  const { window, runtime } = landing(t);
  const doc = window.document;
  const contactSection = doc.getElementById("contacto")!;
  assert.equal(contactSection.tagName, "SECTION");
  assert.equal(contactSection.hidden, false);
  assert.equal(contactSection.closest("details"), null);
  const contact = doc.querySelector<HTMLAnchorElement>(
    '.public-nav [data-section="contacto"]',
  )!;
  assert.equal(
    contact.previousElementSibling?.getAttribute("href"),
    "/acerca-de",
  );
  contact.click();
  assert.equal(doc.activeElement?.id, "web-contact-title");
  const input = doc.querySelector<HTMLInputElement>("#contact-businessName")!;
  input.value = "Mi comercio";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  runtime.render({ focus: false });
  assert.equal(doc.getElementById("contacto")!.hidden, false);
  assert.equal(
    doc.querySelector<HTMLInputElement>("#contact-businessName")!.value,
    "Mi comercio",
  );
  assert.equal(doc.querySelector(".footer-main"), null);
  for (const path of [
    "datos-personales",
    "terminos",
    "eliminacion-cuenta",
    "acerca-de",
  ])
    assert.ok(doc.querySelector(`.public-info-links a[href="/${path}"]`));
});

test("the Android badge opens Google Play while App Store is marked as upcoming", (t) => {
  const { window } = landing(t);
  const doc = window.document;
  assert.equal(
    doc.getElementById("web-app-title")!.textContent,
    "Descarga Tienda Bolsillo",
  );
  assert.doesNotMatch(
    doc.querySelector(".landing-page")!.textContent!,
    /Tienda bolsillo/,
  );
  assert.equal(
    doc.querySelectorAll(".app-stores a, .app-stores button").length,
    1,
  );
  assert.equal(
    doc.querySelector(".app-stores a")!.getAttribute("href"),
    "https://play.google.com/store/apps",
  );
  assert.match(
    doc.querySelector(".app-stores")!.textContent!,
    /Android\s*Google Play/,
  );
  assert.match(
    doc.querySelector(".app-store-coming")!.textContent!,
    /Próximamente\s*App Store/,
  );
});

test("unavailable plans preserve the remaining period order and regular prices", (t) => {
  const { window, state, route } = landing(t);
  const catalog = state().journey.catalog;
  catalog.freeEnabled = false;
  catalog.launchEnabled = false;
  catalog.plans.find((plan) => plan.months === 6)!.enabled = false;
  route("web");
  assert.deepEqual(
    [...window.document.querySelectorAll<HTMLElement>(".public-plan")].map(
      (card) => card.dataset.planId,
    ),
    ["premium"],
  );
  assert.deepEqual(
    [...window.document.querySelectorAll<HTMLElement>(".public-plan-rate")].map(
      (rate) => rate.dataset.planId,
    ),
    ["premium-anual", "premium-mensual"],
  );
  assert.equal(
    window.document.querySelector(".public-price")!.textContent,
    "$119.88 / año",
  );
  assert.equal(window.document.querySelector(".public-plan-offer"), null);
  catalog.plans.forEach((plan) => {
    plan.enabled = false;
  });
  route("web");
  assert.ok(window.document.querySelector(".public-pricing-empty"));
  assert.equal(window.document.querySelector(".public-plan"), null);
});
