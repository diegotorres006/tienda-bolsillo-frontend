// Comparte los catálogos y las etiquetas del registro.

import type { Option, PhotoKey } from "../../domain/types.ts";
export const activities: Option[] = [];
export { geography } from "./geography-ecuador.ts";
export const photoKeys: PhotoKey[] = [
  "facade",
  "sign",
  "interior1",
  "interior2",
];
export const identityFields = {
  personType: "Tipo de persona",
  ruc: "RUC",
  legalName: "Razón social",
  activityStart: "Fecha de inicio de actividad comercial",
  bank: "Banco",
  accountType: "Tipo de cuenta",
  accountNumber: "Número de cuenta",
  holderName: "Nombre del titular",
  holderId: "Cédula del titular",
};
export const representativeFields = {
  representativeFirstName: "Primer nombre",
  representativeSecondName: "Segundo nombre",
  representativeLastName: "Apellido paterno",
  representativeMaternalName: "Apellido materno",
  representativeBirthDate: "Fecha de nacimiento",
  representativeGender: "Género",
  representativeId: "Cédula del representante",
};
export const fileLabels = {
  rucDocument: "RUC activo",
  facade: "Fachada / entrada",
  sign: "Rótulo o letrero",
  interior1: "Interior 1",
  interior2: "Interior 2",
  selfie: "Selfie con el documento del representante",
  appointment: "Nombramiento del representante (opcional)",
  bankCertificate: "Certificado bancario",
};
