// Expone las reglas del registro, los locales, las suscripciones y los pagos.

export { validateBank } from "../features/banking/model.ts";
export {
  groups,
  holderFields,
  holderName,
  initial,
  local,
} from "../features/registration/model.ts";
export {
  validateLocal,
  validateTax,
} from "../features/registration/validation.ts";
export { DAY, TODAY, endDate, time } from "../shared/date.ts";
export { clone } from "../shared/value.ts";
