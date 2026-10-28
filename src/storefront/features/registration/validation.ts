// Valida datos tributarios, mayoría de edad, ubicación, fotografías y horarios.

import * as domain from "../../domain/base.ts";
import type { Identity, Local } from "../../domain/types.ts";
import { TODAY, endDate, time } from "../../shared/date.ts";
import { typedKeys } from "../../shared/object.ts";
import { holderFields } from "./model.ts";
import { hoursError } from "../locations/hours.ts";
export function required(v: object, keys: string[]) {
  return Object.fromEntries(
    keys
      .filter((k) => !String(Reflect.get(v, k) || "").trim())
      .map((k) => [k, "Completa este campo."]),
  );
}
export function validateTax(v: Identity, today: string = TODAY) {
  const e = required(v, [
    "personType",
    "ruc",
    "activityStart",
    ...(v.personType === "Persona jurídica"
      ? ["legalName"]
      : typedKeys(holderFields)),
  ]);
  if (v.ruc && !/^\d{13}$/.test(v.ruc))
    e.ruc = "Introduce un RUC de 13 dígitos.";
  if (v.personType === "Persona natural")
    for (const key of typedKeys(holderFields))
      if (v[key] && !/^[\p{L}][\p{L}\p{M} .’'-]*$/u.test(v[key].trim()))
        e[key] = "Usa letras en los nombres y apellidos.";
  if (
    v.personType &&
    !["Persona natural", "Persona jurídica"].includes(v.personType)
  )
    e.personType = "Selecciona un tipo válido.";
  const gender =
    v.personType === "Persona jurídica" ? "representativeGender" : "gender";
  if (!["Masculino", "Femenino"].includes(v[gender] || ""))
    e[gender] = "Selecciona Masculino o Femenino.";
  // La mayoría de edad se exige al titular o representante, no a la compañía.
  const birth =
    v.personType === "Persona jurídica"
      ? "representativeBirthDate"
      : "birthDate";
  Object.assign(e, required(v, [birth]));
  for (const key of [birth, "activityStart"] as const)
    if (v[key]) {
      try {
        if (time(v[key]) > time(today))
          e[key] = "La fecha no puede estar en el futuro.";
        else if (key === birth && endDate(v[key], 18 * 12) > today)
          e[key] = "El titular o representante debe tener al menos 18 años.";
      } catch {
        e[key] = "Selecciona una fecha válida.";
      }
    }
  if (v.personType === "Persona jurídica")
    Object.assign(
      e,
      required(v, [
        "representativeFirstName",
        "representativeLastName",
        "representativeId",
      ]),
    );
  for (const key of ["rucDocument", "selfie"] as const)
    if (!v[key]) e[key] = "Adjunta el documento requerido.";
  return e;
}
export function validateLocal(v: Local) {
  const e = required(v, [
      "name",
      "address",
      "provinceId",
      "cantonId",
      "parishId",
    ]),
    p = domain.geography.find((p) => p.id === v.provinceId),
    c = p?.cantons.find((c) => c.id === v.cantonId);
  if (v.ruc !== undefined) {
    if (!v.ruc.trim()) e.ruc = "Completa el RUC de esta sucursal.";
    else if (!/^\d{13}$/.test(v.ruc)) e.ruc = "Introduce un RUC de 13 dígitos.";
  }
  if (!p) e.provinceId = "Selecciona una provincia.";
  if (!c) e.cantonId = "Selecciona un cantón válido.";
  if (!c?.parishes.some((p) => p.id === v.parishId))
    e.parishId = "Selecciona una parroquia válida.";
  if (
    !v.point ||
    !Number.isFinite(v.point.lat) ||
    !Number.isFinite(v.point.lng) ||
    Math.abs(v.point.lat) > 90 ||
    Math.abs(v.point.lng) > 180
  )
    e.point = "Selecciona la ubicación del local en el mapa.";
  for (const key of domain.photoKeys)
    if (!v.photos[key]) e[key] = "Adjunta la fotografía del local.";
  const hours = hoursError(v.hours);
  if (hours) e.hours = hours;
  return e;
}
