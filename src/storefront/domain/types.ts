// Define los contratos de datos del estado, las vistas y los controladores.

export type Errors = Record<string, string>;
export type Previews = Record<string, string>;
export interface Attachment {
  name: string;
  type: string;
  size?: number;
  label?: string;
}
export interface Option {
  id: string;
  name: string;
}
export interface Parish extends Option {}
export interface Canton extends Option {
  parishes: Parish[];
}
export interface Province extends Option {
  cantons: Canton[];
}
export type PhotoKey = "facade" | "sign" | "interior1" | "interior2";
export type EvidenceKey =
  PhotoKey | "rucDocument" | "selfie" | "appointment" | "bankCertificate";
export type RepresentativeKey =
  | "representativeFirstName"
  | "representativeSecondName"
  | "representativeLastName"
  | "representativeMaternalName"
  | "representativeBirthDate"
  | "representativeGender"
  | "representativeId";
export type IdentityTextKey =
  | RepresentativeKey
  | "personType"
  | "ruc"
  | "legalName"
  | "activityStart"
  | "bank"
  | "accountType"
  | "accountNumber"
  | "holderName"
  | "holderId"
  | "bankEmail";
export type Identity = Record<IdentityTextKey, string> &
  Record<EvidenceKey, Attachment | null> & {
    firstName?: string;
    secondName?: string;
    lastName?: string;
    maternalName?: string;
    birthDate?: string;
    gender?: string;
    bankSelfie?: Attachment | null;
    registration?: RegistrationSnapshot;
  };
export interface Business {
  businessName: string;
  contactPhone?: string;
  activityIds?: string[];
  email?: string;
  provinceId?: string;
  cantonId?: string;
  parishId?: string;
  termsAccepted?: boolean;
  privacyAccepted?: boolean;
}
export interface AccountForm extends Partial<Business> {
  password?: string;
  passwordConfirmation?: string;
}
export interface Credentials {
  email: string;
  password: string;
}
export type ReviewStatus =
  "incomplete" | "submitted" | "approved" | "rejected" | "changes-requested";
export interface Verification {
  draft: Identity;
  request: Identity | null;
  approved: Identity | null;
  status: ReviewStatus;
  revision: number;
  files?: string[];
  activationRequired?: boolean;
  credentialIssued?: boolean;
}
export interface BankAccount {
  institutionType?: string;
  bank?: string;
  accountType?: string;
  accountNumber?: string;
  holderName?: string;
  holderId?: string;
  bankEmail?: string;
  selfie?: Attachment | null;
  bankCertificate?: Attachment | null;
}
export type HoursKey = "week" | "saturday" | "sunday" | "holiday";
export interface OpeningHours {
  closed: boolean;
  open: string;
  close: string;
}
export interface Local {
  id: string;
  serverId?: number;
  addressId?: number;
  addressDetails?: string;
  name: string;
  ruc?: string;
  address: string;
  provinceId: string;
  cantonId: string;
  parishId: string;
  point: {
    lat: number;
    lng: number;
  } | null;
  photos: Partial<Record<PhotoKey, Attachment | null>>;
  hours: Record<HoursKey, OpeningHours>;
}
export interface PriceOption {
  months?: number;
  days?: number;
  id: string;
  name: string;
  normal: number;
  launch: number;
  enabled: boolean;
  referral?: number;
}
export interface Plan extends PriceOption {
  months: number;
  referral: number;
  featured: boolean;
}
export interface AdPlan extends PriceOption {
  days: number;
}
export interface Catalog {
  version: number;
  taxBps: number;
  freeEnabled: boolean;
  freeName: string;
  freeText: string;
  freeBenefits: string;
  freeDays: number;
  launchEnabled: boolean;
  adLaunchEnabled: boolean;
  referralEnabled: boolean;
  plans: Plan[];
  benefits: string;
  ads: AdPlan[];
}
export interface Subscription {
  planId: string;
  name: string;
  status: "active" | "blocked";
  startsOn: string;
  expiresOn: string;
  launchUsed: boolean;
  referralUsed: boolean;
  remindedFor?: string;
}
export interface ReferencePlan {
  id: string;
  name: string;
  priceCents: number;
  periodLabel: string;
  taxNote: string;
  features: string[];
  durationDays?: number;
  durationMonths?: number;
}
export interface ReferenceSubscription {
  planId: string;
  startsOn: string;
  expiresOn: string;
  remainingDays: number;
}
export interface Quote {
  planId: string;
  name: string;
  kind: "plan" | "ad";
  normal: number;
  net: number;
  vat: number;
  total: number;
  taxBps: number;
  discount: string;
  months: number;
  days: number;
  percent: number;
}
export interface Billing {
  legalName?: string;
  ruc?: string;
  email?: string;
  address?: string;
}
export interface BannerDraft {
  title: string;
  url: string;
  image: Attachment | null;
}
export interface Banner extends BannerDraft {
  id: string;
  startsOn: string;
  expiresOn: string;
  status: string;
}
export type PaymentStatus =
  "draft" | "pending" | "paid" | "rejected" | "cancelled";
export interface Order {
  id: string;
  kind: "plan" | "ad";
  localId: string;
  quote: Quote;
  billing: Billing;
  createdOn: string;
  status: PaymentStatus;
  method: string;
  receipt: Attachment | null;
  applied: boolean;
  banner?: BannerDraft;
}
export interface Incident {
  subject: string;
  description: string;
  status: string;
  repeats: number;
  solution: string;
}
export interface RegistrationSnapshot {
  business?: Business;
  tax: Identity;
  locals: Local[];
  bank: BankAccount;
  extraBanks: BankAccount[];
}
export interface Journey {
  today: string;
  step: number;
  tax: Identity;
  locals: Local[];
  editingLocal: number;
  bank: BankAccount;
  extraBanks: BankAccount[];
  bankEditor: BankAccount | null;
  credential: {
    id: string;
    issuedOn?: string;
  } | null;
  freeUsed: boolean;
  referralAvailable: boolean;
  subscriptions: Record<string, Subscription>;
  subscriptionLocal?: string;
  orders: Order[];
  currentOrder: string | null;
  adDraft: BannerDraft;
  banners: Banner[];
  incidents: Incident[];
  reviewNote: string;
  reviewStep?: number;
  submitted: RegistrationSnapshot | null;
  seq: number;
  adminRole: string;
  adminDraft: Catalog | null;
  catalog: Catalog;
}
export interface Notice {
  id?: number;
  text: string;
  target: string;
  read: boolean;
}
export interface MetricsRange {
  period: string;
  from: string;
  to: string;
}
export interface Recovery {
  email: string;
  requested: boolean;
  verified: boolean;
  readyAt: number;
  code?: string;
}
export interface AppState {
  signupPayload?: Record<string, unknown>;
  registrationRequested?: boolean;
  serverSubscription?: {
    plan_nombre: string;
    estado: string;
    fecha_vencimiento: string | null;
    dias_restantes?: number | null;
    aviso_umbral?: number | null;
  };
  checkout?: {
    transaction_id: string;
    deeplink: string;
    status?: string;
    mensaje?: string;
    suscripcion_activada?: boolean;
  };
  currentUser?: import("../api.ts").BusinessUser;
  publicContactDraft: Record<
    "interest" | "businessName" | "fullName" | "email" | "phone",
    string
  >;
  journey: Journey;
  business: Business;
  registration: AccountForm;
  registrationAccepted: boolean;
  emailVerified: boolean;
  verification: Verification;
  errors: Errors;
  events: Notice[];
  location: {
    key: string;
    label: string;
    point?: { lat: number; lng: number };
  } | null;
  authenticated: boolean;
  account: Credentials;
  access: Partial<Credentials>;
  recovery: Recovery;
  newPassword: AccountForm;
  profileDraft: Business | null;
  bankAccounts: BankAccount[];
  bankDraft: BankAccount;
  commercialViews: Record<string, string>;
  notificationPermission: boolean;
  preferences: {
    fontFamily: string;
    textSize: string;
  };
  busy: boolean;
  nextFailure: boolean;
  otpReadyAt: number;
}
export interface FieldOptions {
  placeholder?: string;
  type?: string;
  autocomplete?: string;
  full?: boolean;
  help?: string;
  options?: (string | Option)[];
  optionGroups?: { label: string; options: (string | Option)[] }[];
  multiple?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  inputmode?: string;
  maxLength?: number;
  pattern?: string;
  max?: string;
}
export interface RenderOptions {
  focus?: boolean;
  field?: string | null;
}
export interface DialogOptions {
  onClose?: (() => void) | null;
  focus?: string | null;
}
export type Action = (element: HTMLButtonElement) => void | Promise<void>;
export type Actions = Record<string, Action>;
export type FormHandler = (
  form: HTMLFormElement,
  button: HTMLElement | null,
) => void | boolean | Promise<void | boolean>;
export type FormHandlers = Record<string, FormHandler>;
export interface ControllerContext {
  state(): AppState;
  previews: Previews;
  localFiles: Record<string, File>;
  go(route: string): void;
  render(options?: RenderOptions): void;
  showErrors(errors: Errors): void;
  addEvent(text: string, target?: string): void;
  toast(message: string): void;
  notice(title: string, html: string): void;
  openDialog(title: string, html: string, options?: DialogOptions): void;
  closeDialog(runCallback?: boolean): void;
  operationError(message: string): void;
}
