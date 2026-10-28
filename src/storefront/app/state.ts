// Crea un borrador vacío para la sesión del negocio.

import * as domain from "../domain/base.ts";
import * as journeyDomain from "../domain/journey.ts";
import type { AppState } from "../domain/types.ts";
export function createInitialState(): AppState {
  const business = {
    businessName: "",
    email: "",
    contactPhone: "",
    activityIds: [],
  };
  return {
    publicContactDraft: {
      interest: "",
      businessName: "",
      fullName: "",
      email: "",
      phone: "",
    },
    journey: journeyDomain.initial(business),
    business,
    registration: {},
    registrationAccepted: false,
    emailVerified: false,
    verification: domain.newVerification(),
    errors: {},
    events: [],
    location: null,
    authenticated: false,
    account: { email: "", password: "" },
    access: { email: "", password: "" },
    recovery: { email: "", requested: false, verified: false, readyAt: 0 },
    newPassword: {},
    profileDraft: null,
    bankAccounts: [],
    bankDraft: {},
    commercialViews: {},
    notificationPermission: false,
    preferences: { fontFamily: "Predeterminada", textSize: "16" },
    busy: false,
    nextFailure: false,
    otpReadyAt: 0,
  };
}
