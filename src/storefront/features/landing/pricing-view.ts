import type { Catalog, Plan } from "../../domain/types.ts";
import { esc } from "../../ui/escape.ts";
import { icon } from "../../ui/icons.ts";
import { money } from "../../ui/journey-controls.ts";

const price = (catalog: Catalog, plan: Plan) =>
  catalog.launchEnabled ? plan.launch : plan.normal;

function benefits(value: string) {
  return `<ul class="public-benefits">${value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => `<li>${icon("check")}<span>${esc(item)}</span></li>`)
    .join("")}</ul>`;
}

function freeCard(catalog: Catalog) {
  return `<article class="plan-card public-plan public-plan-free" data-plan-id="free" aria-labelledby="public-free-title">
    <h3 class="plan-ribbon" id="public-free-title">${esc(catalog.freeName)}</h3>
    <div class="plan-commercial"><p class="public-free-offer">Bono de bienvenida</p><div class="public-price-block"><p class="public-price">$0<span> durante ${esc(catalog.freeDays)} días</span></p><p class="public-plan-description">${esc(catalog.freeText)}</p></div></div>
    <div class="plan-inclusions"><div class="public-plan-features"><h4 class="sr-only">Incluido en ${esc(catalog.freeName)}</h4>${benefits(catalog.freeBenefits)}</div><p class="public-plan-footnote">Una sola activación por negocio, en el local matriz.</p><a class="button" href="#registro">Comenzar con ${esc(catalog.freeName)}</a></div>
  </article>`;
}

function premiumCard(catalog: Catalog, plans: Plan[]) {
  return `<article class="plan-card public-plan public-plan-premium" data-plan-id="premium" aria-labelledby="public-premium-title">
    <h3 class="plan-ribbon" id="public-premium-title">Premium</h3>
    <div class="plan-commercial"><p class="public-plan-description">El plan completo para crecer</p>
    <div class="public-price-block public-premium-rates">${plans
      .map((plan) => {
        const period =
          plan.months === 12
            ? "año"
            : plan.months === 6
              ? "seis meses"
              : plan.months === 1
                ? "mes"
                : `${plan.months} meses`;
        return `<div class="public-plan-rate" data-plan-id="${esc(plan.id)}" role="group" aria-label="${esc(plan.name)}"><p class="public-price">${money(price(catalog, plan))}<span> / ${esc(period)}${plan.months === 1 ? " + IVA" : ""}</span></p>${plan.months === 6 ? `<span class="public-popular">${icon("star")}<span>Más popular</span></span>` : ""}</div>`;
      })
      .join("")}</div>
    </div><div class="plan-inclusions"><div class="public-plan-features"><h4 class="sr-only">Incluido en Premium</h4>${benefits(catalog.benefits)}</div><a class="button" href="#registro">Registrar mi negocio</a></div>
  </article>`;
}

function comparison(catalog: Catalog, plans: Plan[]) {
  return `<details class="public-compare">
    <summary>Compara${icon("chevron")}</summary>
    <div class="public-compare-table" role="region" aria-label="Comparación de planes" tabindex="0"><table>
      <caption class="sr-only">Comparación de ${esc(catalog.freeName)} y las modalidades Premium</caption>
      <thead><tr><th scope="col">Qué comparas</th><th scope="col">${esc(catalog.freeName)}</th>${plans.map((plan) => `<th scope="col">${esc(plan.name)}</th>`).join("")}</tr></thead>
      <tbody>
        <tr><th scope="row">Importe</th><td><strong>$0</strong></td>${plans.map((plan) => `<td><strong>${money(price(catalog, plan))}</strong> + IVA</td>`).join("")}</tr>
        <tr><th scope="row">Duración</th><td>${esc(catalog.freeDays)} días</td>${plans.map((plan) => `<td>${esc(plan.months)} ${plan.months === 1 ? "mes" : "meses"}</td>`).join("")}</tr>
        <tr><th scope="row">Beneficios</th><td>${benefits(catalog.freeBenefits)}</td>${plans.map(() => `<td>${benefits(catalog.benefits)}</td>`).join("")}</tr>
        <tr><th scope="row">Aplicación</th><td>Una sola activación en el local matriz.</td>${plans.map(() => "<td>Una suscripción para cada local.</td>").join("")}</tr>
      </tbody>
    </table></div>
  </details>`;
}

export function publicPricing(catalog: Catalog) {
  const plans = catalog.plans
    .filter((plan) => plan.enabled)
    .sort((a, b) => b.months - a.months);
  if (!plans.length && !catalog.freeEnabled)
    return '<p class="notice info public-pricing-empty" role="status">Por ahora no hay planes publicados. Puedes consultar las opciones cuando estén disponibles.</p>';
  return `<div class="plan-grid public-pricing">${catalog.freeEnabled ? freeCard(catalog) : ""}${plans.length ? premiumCard(catalog, plans) : ""}</div>
    ${catalog.freeEnabled && plans.length ? comparison(catalog, plans) : ""}`;
}
