// Valida entidades, datos del titular y documentos de las cuentas del registro.

import * as domain from "../../domain/base.ts";
import type { BankAccount } from "../../domain/types.ts";
import { required } from "../registration/validation.ts";
import { institutionType } from "./institutions.ts";
export function validateBank(v: BankAccount) {
  const e = required(v, [
    "bank",
    "accountType",
    "accountNumber",
    "holderName",
    "holderId",
  ]);
  if (!["Banco", "Cooperativa", "Mutualista"].includes(v.institutionType || ""))
    e.bank = "Selecciona una institución válida.";
  if (!institutionType(v.bank) || institutionType(v.bank) !== v.institutionType)
    e.bank = "Selecciona una institución del catálogo.";
  if (
    !["Ahorro", "Corriente"].includes(v.accountType || "") ||
    (v.institutionType !== "Banco" && v.accountType !== "Ahorro")
  )
    e.accountType = "Cooperativas y mutualistas solo admiten Ahorro.";
  if (v.bankEmail && !domain.validEmail(v.bankEmail))
    e.bankEmail = "Introduce un correo válido o deja el campo vacío.";
  for (const key of ["bankCertificate"] as const)
    if (!v[key]) e[key] = "Adjunta el documento requerido.";
  return e;
}
