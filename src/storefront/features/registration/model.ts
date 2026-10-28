// Define el borrador del negocio, sus locales del registro.

import * as domain from "../../domain/base.ts";
import type { Business, Identity, Journey, Local } from "../../domain/types.ts";
import { TODAY } from "../../shared/date.ts";
import { typedKeys } from "../../shared/object.ts";
import { createCatalog } from "../catalogs/pricing.ts";
export const holderFields = {
  lastName: "Apellido paterno",
  maternalName: "Apellido materno",
  firstName: "Primer nombre",
  secondName: "Segundo nombre",
};
export const holderName = (v: Identity) =>
  typedKeys(holderFields)
    .map((k) => (v[k] || "").trim())
    .filter(Boolean)
    .join(" ");
export const groups = {
  week: "Lunes a viernes",
  saturday: "Sábado",
  sunday: "Domingo",
  holiday: "Feriados",
};
export function local(id: string = "matriz"): Local {
  return {
    id,
    name: id === "matriz" ? "Local matriz" : "Sucursal",
    address: "",
    provinceId: "",
    cantonId: "",
    parishId: "",
    point: null,
    photos: {},
    hours: Object.fromEntries(
      typedKeys(groups).map((key) => [
        key,
        { closed: ["sunday", "holiday"].includes(key), open: "", close: "" },
      ]),
    ) as Local["hours"],
  };
}
export function initial(business: Partial<Business> = {}): Journey {
  const main = local();
  for (const key of ["provinceId", "cantonId", "parishId"] as const)
    main[key] = business[key] || "";
  return {
    today: TODAY,
    step: 0,
    tax: {
      ...domain.emptyIdentity(),
      birthDate: "",
      gender: "",
      ...Object.fromEntries(typedKeys(holderFields).map((k) => [k, ""])),
    },
    locals: [main],
    editingLocal: 0,
    bank: {
      institutionType: "Banco",
      bank: "",
      accountType: "Ahorro",
      bankEmail: "",
    },
    extraBanks: [],
    bankEditor: null,
    credential: null,
    freeUsed: false,
    referralAvailable: false,
    subscriptions: {},
    orders: [],
    currentOrder: null,
    adDraft: { title: "", url: "", image: null },
    banners: [],
    incidents: [],
    reviewNote: "",
    submitted: null,
    seq: 0,
    adminRole: "",
    adminDraft: null,
    catalog: createCatalog(),
  };
}
