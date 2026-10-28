// Compone la portada de Mi Negocio, sus planes y el acceso a la aplicación móvil.

import type { AppState } from "../../domain/types.ts";
import { icon } from "../../ui/icons.ts";
import * as ui from "../../ui/index.ts";
import { publicPricing } from "./pricing-view.ts";
import { contactView } from "./contact-view.ts";

function navigation() {
  return `<nav class="public-nav" aria-label="Navegación de la portada">
    <a href="#registro">Mi Negocio</a>
    <a href="#web" data-section="precios">Planes y Precios</a>
    <a href="#web" data-section="descargar-app">App móvil</a>
    <span class="info-about-contact"><a href="/acerca-de">Acerca de</a><a href="#web" data-section="contacto">Contacto</a></span>
  </nav>`;
}

function heroCarousel() {
  const images = [
    [
      "/storefront/portada-comercio.jpg",
      "Comerciante usando una tableta en su tienda de alimentos.",
    ],
    [
      "/1.png",
      "Compra de ropa y accesorios por internet desde una computadora.",
    ],
    [
      "/3.jpg",
      "Carrito con paquetes junto a una computadora para compras en línea.",
    ],
  ];
  return `<div class="hero-carousel" role="group" aria-roledescription="carrusel" aria-label="Actividades comerciales">
    <div class="hero-photo" id="hero-image-track">
      ${images.map(([src, alt], index) => `<a href="#registro" class="hero-slide" data-hero-slide="${index}" aria-hidden="${index !== 0}" ${index ? "hidden inert" : ""}><img src="${src}" alt="${alt}" width="800" height="450" decoding="async" ${index ? 'loading="eager" fetchpriority="low"' : 'fetchpriority="high"'}></a>`).join("")}
    </div>
    <div class="hero-carousel-controls"><div class="hero-floating-dots" role="group" aria-label="Seleccionar imagen">
        ${images.map((_, index) => `<button type="button" class="hero-progress ${index ? "" : "is-active"}" data-hero-indicator="${index}" data-action="landing-hero-select" data-slide="${index}" aria-label="Ver imagen ${index + 1}" aria-pressed="${index === 0}" aria-controls="hero-image-track"></button>`).join("")}
      </div><p id="hero-position" class="sr-only" aria-live="off">1 de ${images.length}</p></div>
  </div>`;
}

function appDownload() {
  // Iconos adaptados de Bootstrap Icons; licencia en assets/LICENSE-bootstrap-icons.txt.
  return `<section class="public-app" id="descargar-app" aria-labelledby="web-app-title">
    <div class="home-container app-download">
      <div class="app-download-copy">
        <p class="app-eyebrow">App móvil</p>
        <h2 id="web-app-title" tabindex="-1">Descarga Tienda Bolsillo</h2>
        <div class="app-stores">
          <a class="app-store-badge" href="https://play.google.com/store/apps" target="_blank" rel="noopener noreferrer" aria-label="Abrir Google Play en una nueva pestaña">
            <svg class="store-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path fill="#fbbc04" d="M14.222 9.374c1.037-.61 1.037-2.137 0-2.748L11.528 5.04 8.32 8l3.207 2.96z"/>
              <path fill="#ea4335" d="M10.627 11.49 7.583 8.68 1.03 14.73c.201 1.029 1.36 1.61 2.303 1.055z"/>
              <path fill="#4285f4" d="M1 13.396V2.603L6.846 8z"/>
              <path fill="#34a853" d="M1.03 1.27l6.553 6.05 3.044-2.81L3.333.215C2.39-.341 1.231.24 1.03 1.27z"/>
            </svg>
            <span><small>Android</small><strong>Google Play</strong></span>
          </a>
          <div class="app-store-badge app-store-coming" aria-label="App Store, próximamente">
            <svg class="store-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M11.182.008C11.148-.03 9.923.023 8.857 1.18c-1.066 1.156-.902 2.482-.878 2.516s1.52.087 2.475-1.258.762-2.391.728-2.43m3.314 11.733c-.048-.096-2.325-1.234-2.113-3.422s1.675-2.789 1.698-2.854-.597-.79-1.254-1.157a3.7 3.7 0 0 0-1.563-.434c-.108-.003-.483-.095-1.254.116-.508.139-1.653.589-1.968.607-.316.018-1.256-.522-2.267-.665-.647-.125-1.333.131-1.824.328-.49.196-1.422.754-2.074 2.237-.652 1.482-.311 3.83-.067 4.56s.625 1.924 1.273 2.796c.576.984 1.34 1.667 1.659 1.899s1.219.386 1.843.067c.502-.308 1.408-.485 1.766-.472.357.013 1.061.154 1.782.539.571.197 1.111.115 1.652-.105.541-.221 1.324-1.059 2.238-2.758q.52-1.185.473-1.282"/></svg>
            <span><small>Próximamente</small><strong>App Store</strong></span>
          </div>
        </div>
      </div>
      <figure class="app-preview">
        <div class="app-phone" role="img" aria-label="Teléfono ilustrativo con el logo de Tienda Bolsillo y Mi Negocio.">
          <svg class="app-phone-frame" viewBox="0 0 260 520" width="260" height="520" aria-hidden="true" focusable="false">
            <path d="M2 108v42m0 16v42m256-82v58" fill="none" stroke="#6b7280" stroke-width="3" stroke-linecap="round"/>
            <rect x="4" y="2" width="252" height="516" rx="40" fill="#111111"/>
            <rect x="11" y="9" width="238" height="502" rx="33" fill="white"/>
            <rect x="94" y="18" width="72" height="18" rx="9" fill="#111111"/>
            <circle cx="154" cy="27" r="3" fill="#374151"/>
            <rect x="101" y="497" width="58" height="4" rx="2" fill="#111111"/>
          </svg>
          <div class="app-phone-screen" aria-hidden="true"><span class="brand-logo app-phone-logo"></span><strong>Tienda Bolsillo</strong><span class="app-phone-name">Mi Negocio</span></div>
        </div>
      </figure>
    </div>
  </section>`;
}

function footer() {
  return `<footer class="public-footer"><div class="home-container footer-content"><nav class="public-info-links" aria-label="Información de Tienda Bolsillo"><a href="/datos-personales">Mis Datos Personales</a><a href="/terminos">Términos y Condiciones</a><a href="/eliminacion-cuenta">Eliminación de Cuenta</a><a href="/acerca-de">Acerca de</a></nav><a class="footer-email" href="mailto:marketing@tiendabolsillo.com">marketing@tiendabolsillo.com</a><p>© ${new Date().getFullYear()} Tienda Bolsillo — Todos los derechos reservados.</p></div></footer>`;
}

export function web(state: AppState) {
  return `<div class="landing-page">
    <div class="public-header">${ui.header(state, true, { navigationMarkup: navigation(), showAccountLinks: false, showAdminLink: true })}</div>
    <main id="main-content" tabindex="-1" class="web-main">
      <section class="web-hero" aria-labelledby="web-title">
        <div class="hero-layout">
          ${heroCarousel()}
          <div class="home-container hero-copy-container"><div class="web-hero-copy">
            <h1 id="web-title" tabindex="-1">Crea tu negocio en <span>Tienda Bolsillo.</span></h1>
            <p>Registra tus locales, configura sus horarios y prepara tu vitrina digital.</p>
            <div class="actions">
              ${ui.link("Crear mi negocio", "registro", "button")}
              <a class="button hero-secondary" href="#web" data-section="descargar-app">Descarga la app</a>
            </div>
          </div></div>
        </div>
      </section>

      <section class="home-container web-section public-plans-section" id="precios" aria-labelledby="web-plans-title">
        <div class="public-section-heading pricing-intro"><h2 id="web-plans-title" tabindex="-1">Planes y Precios</h2><p>Elige la modalidad Premium para tu negocio.</p></div>
        ${publicPricing(state.journey.catalog)}
      </section>

      ${appDownload()}
      ${contactView(state.publicContactDraft)}
    </main>
    ${footer()}
    <button type="button" class="back-to-top" data-section="main-content" aria-label="Volver arriba" title="Volver arriba">${icon("arrow")}</button>
  </div>`;
}
