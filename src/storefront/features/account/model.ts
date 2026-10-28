// Valida los datos de acceso y los códigos recibidos por correo.

import type {
  AccountForm,
  Business,
  Errors,
  Identity,
} from "../../domain/types.ts";
import { email, has } from "../../shared/value.ts";
import { contactPhoneError } from "../../shared/phone.ts";
import { activities, geography } from "../catalogs/data.ts";
export function validateAccount(v: AccountForm) {
  const e: Errors = {};
  if (!email(v.email)) e.email = "Introduce un correo electrónico válido.";
  if (
    typeof v.password !== "string" ||
    v.password.length < 8 ||
    v.password.length > 128
  )
    e.password = "Usa entre 8 y 128 caracteres.";
  if (!v.passwordConfirmation || v.passwordConfirmation !== v.password)
    e.passwordConfirmation = "Las contraseñas deben coincidir.";
  const phoneError = contactPhoneError(v.contactPhone);
  if (phoneError) e.contactPhone = phoneError;
  if (!v.termsAccepted) e.termsAccepted = "Acepta los Términos y Condiciones.";
  if (!v.privacyAccepted)
    e.privacyAccepted = "Acepta la Política de Privacidad.";
  return e;
}
export function validateBusiness(v: Partial<Business>) {
  const e: Errors = {};
  if (!has(v.businessName)) e.businessName = "Completa el nombre comercial.";
  if (
    !Array.isArray(v.activityIds) ||
    !v.activityIds.length ||
    v.activityIds.some((id) => !activities.some((a) => a.id === id))
  )
    e.activityIds = "Selecciona al menos una actividad comercial del catálogo.";
  return e;
}
export function validateRegistration(v: AccountForm) {
  const e: Errors = { ...validateAccount(v), ...validateBusiness(v) };
  for (const key of ["provinceId", "cantonId", "parishId"] as const)
    if (!has(v[key])) e[key] = "Selecciona la ubicación del negocio.";
  const province = geography.find((p) => p.id === v.provinceId),
    canton = province?.cantons.find((c) => c.id === v.cantonId);
  if (v.provinceId && !province)
    e.provinceId = "Selecciona una provincia del catálogo.";
  if (v.cantonId && !canton)
    e.cantonId = "Selecciona un cantón de la provincia elegida.";
  if (v.parishId && !canton?.parishes.some((p) => p.id === v.parishId))
    e.parishId = "Selecciona una parroquia del cantón elegido.";
  return e;
}
export function codeFormat(value: unknown) {
  return typeof value === "string" && /^\d{6}$/.test(value);
}
export function registrationCodeFormat(value: unknown) {
  return typeof value === "string" && /^[0-9a-f]{6}$/i.test(value);
}
export function signupIdentity(tax: Identity) {
  const natural = tax.personType === "Persona natural";
  const gender = natural ? tax.gender : tax.representativeGender;
  return {
    tipo_persona: natural ? "N" : "J",
    ruc: tax.ruc,
    cedula: natural ? tax.ruc.slice(0, 10) : tax.representativeId,
    razon_social: natural
      ? [tax.firstName, tax.secondName, tax.lastName, tax.maternalName]
          .filter(Boolean)
          .join(" ")
      : tax.legalName,
    primer_nombre_representante: natural
      ? tax.firstName
      : tax.representativeFirstName,
    segundo_nombre_representante:
      (natural ? tax.secondName : tax.representativeSecondName) || undefined,
    apellido_paterno_representante: natural
      ? tax.lastName
      : tax.representativeLastName,
    apellido_materno_representante:
      (natural ? tax.maternalName : tax.representativeMaternalName) ||
      undefined,
    fecha_nacimiento_representante: natural
      ? tax.birthDate
      : tax.representativeBirthDate,
    sexo_representante:
      gender === "Masculino" ? "M" : gender === "Femenino" ? "F" : undefined,
    fecha_inicio_actividad_comercial: tax.activityStart,
  };
}
export function validateNewPassword(v: AccountForm) {
  const e: Errors = {};
  if (
    typeof v.password !== "string" ||
    v.password.length < 8 ||
    !/[A-Z]/.test(v.password) ||
    !/[a-z]/.test(v.password) ||
    !/[0-9]/.test(v.password) ||
    !/[\p{P}\p{S}]/u.test(v.password)
  )
    e.password =
      "Usa al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.";
  if (!v.passwordConfirmation || v.passwordConfirmation !== v.password)
    e.passwordConfirmation = "Las contraseñas deben coincidir.";
  return e;
}
