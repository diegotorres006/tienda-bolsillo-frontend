"use client";

import { useEffect } from "react";
import { mountStorefront } from "./app/main";
import { web } from "./features/landing/views";
import { createInitialState } from "./app/state";
import "leaflet/dist/leaflet.css";
import "./css/base.css";
import "./css/layout.css";
import "./css/forms.css";
import "./css/dialogs.css";
import "./css/responsive.css";
import "./css/components.css";
import "./css/flow.css";
import "./css/landing.css";
import "./css/registration.css";
import "./css/integration.css";

export default function Storefront() {
  useEffect(() => mountStorefront(), []);
  return (
    <div className="storefront">
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>
      <div
        id="app"
        dangerouslySetInnerHTML={{ __html: web(createInitialState()) }}
      />
      <dialog id="dialog" aria-labelledby="dialog-title">
        <div id="dialog-content" />
      </dialog>
      <div id="toast" role="status" aria-live="polite" />
      <noscript>Activa JavaScript para usar Tienda Bolsillo.</noscript>
    </div>
  );
}
