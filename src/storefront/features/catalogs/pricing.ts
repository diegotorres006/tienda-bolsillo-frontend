// Define los precios y las reglas iniciales de suscripciones, promociones y anuncios.

import type { Catalog } from "../../domain/types.ts";
export function createCatalog(): Catalog {
  // La portada presenta las tarifas publicadas; el servidor determina el importe del cobro.
  return {
    version: 1,
    taxBps: 1500,
    freeEnabled: true,
    freeName: "Free",
    freeText: "Un bono de bienvenida para el usuario nuevo.",
    freeBenefits: "Función Avanzada\nSoporte ChatBot",
    freeDays: 45,
    launchEnabled: true,
    adLaunchEnabled: true,
    referralEnabled: true,
    plans: [
      {
        id: "premium-mensual",
        name: "Premium mensual",
        months: 1,
        normal: 999,
        launch: 499,
        referral: 20,
        enabled: true,
        featured: true,
      },
      {
        id: "premium-semestral",
        name: "Premium semestral",
        months: 6,
        normal: 5994,
        launch: 2499,
        referral: 35,
        enabled: true,
        featured: false,
      },
      {
        id: "premium-anual",
        name: "Premium anual",
        months: 12,
        normal: 11988,
        launch: 3999,
        referral: 55,
        enabled: true,
        featured: false,
      },
    ],
    benefits: "Función Avanzada PRO\nKPI Crecer en Ventas\nSoporte VIP",
    ads: [
      {
        id: "ad-7",
        name: "Banner 7 días",
        days: 7,
        normal: 1000,
        launch: 500,
        enabled: true,
      },
      {
        id: "ad-15",
        name: "Banner 15 días",
        days: 15,
        normal: 1500,
        launch: 899,
        enabled: true,
      },
      {
        id: "ad-30",
        name: "Banner 30 días",
        days: 30,
        normal: 2500,
        launch: 1500,
        enabled: true,
      },
    ],
  };
}
