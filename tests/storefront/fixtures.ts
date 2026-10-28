import { initial } from "../../src/storefront/features/registration/model.ts";
export function registrationFixture() {
  const journey = initial();
  const attachment = { name: "fixture.jpg", type: "image/jpeg", size: 7 };
  Object.assign(journey.tax, {
    personType: "Persona natural",
    ruc: "0102030405001",
    legalName: "Ana Lopez",
    firstName: "Ana",
    lastName: "Lopez",
    maternalName: "Perez",
    secondName: "Maria",
    birthDate: "1990-01-01",
    gender: "Femenino",
    activityStart: "2020-01-01",
    rucDocument: attachment,
    selfie: attachment,
    representativeFirstName: "Ana",
    representativeLastName: "Lopez",
    representativeId: "0102030405",
    representativeBirthDate: "1990-01-01",
    representativeGender: "Femenino",
  });
  Object.assign(journey.locals[0], {
    address: "Dirección de prueba",
    provinceId: "01",
    cantonId: "0101",
    parishId: "010150",
    point: { lat: -2.9, lng: -79 },
    photos: {
      facade: attachment,
      sign: attachment,
      interior1: attachment,
      interior2: attachment,
    },
  });
  for (const day of Object.values(journey.locals[0].hours)) {
    day.open = "08:00";
    day.close = "18:00";
  }
  journey.bank = {
    institutionType: "Banco",
    bank: "BANCO REAL",
    accountType: "Ahorro",
    accountNumber: "12345678",
    holderName: "Ana Lopez",
    holderId: "0102030405",
    bankCertificate: attachment,
  };
  return journey;
}
