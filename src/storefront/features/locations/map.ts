import type { CircleMarker, Map as LeafletMap } from "leaflet";
import type { ControllerContext, Local } from "../../domain/types.ts";
import { button, esc } from "../../ui/index.ts";

type Point = NonNullable<Local["point"]>;

export function coordinatePoint(lat: string, lng: string): Point | null {
  if (!lat.trim() || !lng.trim()) return null;
  const point = { lat: Number(lat), lng: Number(lng) };
  return Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lng) <= 180
    ? point
    : null;
}

export function openLocationMap(
  ctx: Pick<ControllerContext, "openDialog" | "closeDialog">,
  initial: Local["point"],
  onConfirm: (point: Point) => void,
) {
  let map: LeafletMap | undefined;
  let marker: CircleMarker | undefined;
  let selected = initial;
  ctx.openDialog(
    "Ubicación del local",
    `
    <p>Haz clic en el mapa para colocar el local. Puedes acercar, mover el mapa o introducir las coordenadas.</p>
    <div class="location-map-stage" data-location-map aria-label="Mapa de OpenStreetMap; selecciona un punto con el ratón o introduce sus coordenadas"></div>
    <p class="help" id="location-map-status" role="status">Cargando mapa…</p>
    <div class="fields location-coordinates">
      <div class="field"><label for="location-latitude">Latitud <span class="required">*</span></label><input id="location-latitude" type="number" min="-90" max="90" step="any" required value="${esc(initial?.lat ?? "")}"></div>
      <div class="field"><label for="location-longitude">Longitud <span class="required">*</span></label><input id="location-longitude" type="number" min="-180" max="180" step="any" required value="${esc(initial?.lng ?? "")}"></div>
    </div>
    <p class="error-text" id="location-map-error" role="alert" hidden></p>
    <div class="actions"><button class="button secondary" type="button" id="location-geolocate">Usar mi ubicación</button><button class="button" type="button" id="location-confirm" ${initial ? "" : "disabled"}>Confirmar ubicación</button>${button("Cancelar", "dialog-close", "secondary")}</div>
  `,
  );
  const stage = document.querySelector<HTMLElement>("[data-location-map]")!;
  const dialog = stage.closest("dialog")!;
  const lat = document.getElementById("location-latitude") as HTMLInputElement;
  const lng = document.getElementById("location-longitude") as HTMLInputElement;
  const confirm = document.getElementById(
    "location-confirm",
  ) as HTMLButtonElement;
  const locate = document.getElementById(
    "location-geolocate",
  ) as HTMLButtonElement;
  const status = document.getElementById("location-map-status")!;
  const error = document.getElementById("location-map-error")!;
  let placeMarker: ((point: Point) => void) | undefined;
  function select(point: Point, center = false) {
    selected = point;
    lat.value = String(point.lat);
    lng.value = String(point.lng);
    confirm.disabled = false;
    lat.removeAttribute("aria-invalid");
    lng.removeAttribute("aria-invalid");
    error.hidden = true;
    placeMarker?.(point);
    if (center) map?.setView([point.lat, point.lng], 17);
    status.textContent = `Punto seleccionado: ${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}.`;
  }
  function editCoordinates() {
    const point = coordinatePoint(lat.value, lng.value);
    selected = point;
    confirm.disabled = !point;
    lat.setAttribute("aria-invalid", String(!point));
    lng.setAttribute("aria-invalid", String(!point));
    if (point) select(point, true);
    else {
      marker?.remove();
      marker = undefined;
      error.textContent =
        "Introduce una latitud entre -90 y 90 y una longitud entre -180 y 180.";
      error.hidden = false;
    }
  }
  lat.addEventListener("input", editCoordinates);
  lng.addEventListener("input", editCoordinates);
  locate.addEventListener("click", () => {
    if (!navigator.geolocation) {
      error.textContent =
        "Este navegador no ofrece geolocalización. Selecciona un punto o escribe las coordenadas.";
      error.hidden = false;
      return;
    }
    locate.disabled = true;
    status.textContent = "Obteniendo tu ubicación…";
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!stage.isConnected) return;
        locate.disabled = false;
        select(
          { lat: position.coords.latitude, lng: position.coords.longitude },
          true,
        );
      },
      () => {
        if (!stage.isConnected) return;
        locate.disabled = false;
        error.textContent =
          "No se pudo obtener tu ubicación. Revisa el permiso o selecciona un punto en el mapa.";
        error.hidden = false;
        status.textContent = "Selecciona un punto o introduce las coordenadas.";
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  });
  confirm.addEventListener("click", () => {
    const point = coordinatePoint(lat.value, lng.value);
    if (!point) return editCoordinates();
    cleanup();
    ctx.closeDialog(false);
    onConfirm(point);
  });
  const observer = new document.defaultView!.MutationObserver(() => {
    if (!stage.isConnected || !dialog.open) cleanup();
  });
  function cleanup() {
    observer.disconnect();
    dialog.removeEventListener("close", cleanup);
    map?.remove();
    map = undefined;
  }
  observer.observe(dialog, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });
  dialog.addEventListener("close", cleanup);
  void import("leaflet")
    .then((L) => {
      if (!stage.isConnected || !dialog.open) return;
      map = L.map(stage).setView(
        initial ? [initial.lat, initial.lng] : [-1.5, -78.5],
        initial ? 16 : 6,
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      })
        .on("tileerror", () => {
          status.textContent =
            "No se pudo cargar la cartografía. Puedes introducir las coordenadas.";
        })
        .addTo(map);
      placeMarker = (point) => {
        if (marker) marker.setLatLng([point.lat, point.lng]);
        else
          marker = L.circleMarker([point.lat, point.lng], {
            radius: 9,
            color: "#b91c1c",
            fillColor: "#b91c1c",
            fillOpacity: 0.8,
          }).addTo(map!);
      };
      map.on("click", (event) =>
        select({ lat: event.latlng.lat, lng: event.latlng.wrap().lng }),
      );
      if (selected) select(selected);
      else
        status.textContent = "Haz clic en el mapa para seleccionar el local.";
      map.invalidateSize();
    })
    .catch(() => {
      if (stage.isConnected)
        status.textContent =
          "No se pudo cargar el mapa. Puedes introducir las coordenadas.";
    });
}
