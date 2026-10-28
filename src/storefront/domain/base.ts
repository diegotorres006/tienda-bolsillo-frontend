// Expone reglas comunes de cuenta, identidad, catálogos y métricas.

export {
  codeFormat,
  registrationCodeFormat,
  validateAccount,
  validateBusiness,
  validateNewPassword,
  validateRegistration,
} from "../features/account/model.ts";
export {
  activities,
  fileLabels,
  geography,
  identityFields,
  photoKeys,
  representativeFields,
} from "../features/catalogs/data.ts";
export {
  canOperate,
  emptyIdentity,
  newVerification,
} from "../features/identity/model.ts";
export { fileError } from "../shared/uploads.ts";
export { email as validEmail } from "../shared/value.ts";
