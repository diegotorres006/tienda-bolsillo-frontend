import type { Identity, Verification } from "../../domain/types.ts";
export function emptyIdentity(): Identity {
  return {
    personType: "",
    ruc: "",
    legalName: "",
    activityStart: "",
    bank: "",
    accountType: "",
    accountNumber: "",
    holderName: "",
    holderId: "",
    bankEmail: "",
    representativeFirstName: "",
    representativeSecondName: "",
    representativeLastName: "",
    representativeMaternalName: "",
    representativeBirthDate: "",
    representativeGender: "",
    representativeId: "",
    facade: null,
    sign: null,
    interior1: null,
    interior2: null,
    rucDocument: null,
    selfie: null,
    appointment: null,
    bankCertificate: null,
  };
}
export function newVerification(): Verification {
  return {
    draft: emptyIdentity(),
    request: null,
    approved: null,
    status: "incomplete",
    revision: 0,
  };
}
export const canOperate = (value: Verification) => value.status === "approved";
