import { request } from "../../api.ts";
import type {
  AppState,
  BankAccount,
  ControllerContext,
  Local,
  Option,
} from "../../domain/types.ts";
import {
  bankCatalog,
  setInstitutions,
  type BankCatalog,
} from "../banking/institutions.ts";
import { activities, geography, photoKeys } from "../catalogs/data.ts";
import { groups, local as emptyLocal } from "./model.ts";

interface GeoRow {
  id: number;
  nombre: string;
  codigo?: string;
}
interface CategoryRow {
  id: number;
  nombre: string;
  estado: string;
}
interface Page<T> {
  items: T[];
  total_pages: number;
}
interface StoreRow {
  id: number;
  nombre_local: string;
  tipo_local: string;
  direccion_id?: number;
}
interface AddressRow {
  id: number;
  referencia: string;
  latitud: string;
  longitud: string;
  detalles?: string;
  provincia?: GeoRow;
  canton?: GeoRow;
  parroquia?: GeoRow;
}
export interface IdentityResponse {
  id: number;
  estado: "PENDIENTE" | "APROBADO" | "RECHAZADO";
  motivo_rechazo?: string;
  documentos?: { nombre_archivo: string }[];
}
let catalogs: Promise<void> | undefined;
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/\s+/g, " ")
    .trim();

export async function ensureCatalogs(ctx?: Pick<ControllerContext, "render">) {
  if (!catalogs)
    catalogs = Promise.all([
      request<BankCatalog[]>("/api/bancos/"),
      request<CategoryRow[]>("/api/categorias"),
    ])
      .then(([banks, categories]) => {
        if (!banks.length || !categories.length)
          throw new Error(
            "Los catálogos bancario y comercial no están disponibles.",
          );
        setInstitutions(banks);
        activities.splice(
          0,
          activities.length,
          ...categories
            .filter((row) => row.estado === "ACTIVO")
            .map((row) => ({ id: String(row.id), name: row.nombre })),
        );
      })
      .catch((error) => {
        catalogs = undefined;
        throw error;
      });
  await catalogs;
  ctx?.render({ focus: false });
}

export async function resolveBank(name: string | undefined) {
  await ensureCatalogs();
  const bank = bankCatalog.find(
    (row) =>
      fold(row.nombre_banco) === fold(name || "") || String(row.id) === name,
  );
  if (!bank)
    throw new Error(
      "Selecciona una institución del catálogo bancario actualizado.",
    );
  return bank.id;
}

export async function resolveCategoryIds(ids: string[] | undefined) {
  await ensureCatalogs();
  if (
    !ids?.length ||
    ids.some((id) => !activities.some((row) => row.id === id))
  )
    throw new Error(
      "Selecciona las actividades del catálogo comercial actualizado.",
    );
  return ids.map(Number);
}

const parishAliases: Record<string, string> = {
  "0902": "Alfredo Baquerizo Moreno",
  "0920": "Yaguachi",
  "1509": "Carlos J. Arosemena",
  "1802": "Baños",
  "010107": "Huayna Cápac",
  "010170": "El Valle",
  "060956": "Bilbao (cab.en Quilluyacu)",
  "070653": "Tendales (cab.en Puerto Tendales)",
  "080153": "Coronel Carlos Concha Torres (cab.en Huele)",
  "080250": "Valdez (limones)",
  "080358": "San José de Chamanga (cab.en Chamanga)",
  "100358": "Vacas Galindo (cab.en San Miguel Alto)",
  "111452": "12 de Diciembre (cab.en Achiotes)",
  "130658": "Puerto de Cayo",
  "140450": "Palora (metzera)",
  "180652": "Yanayacu-mochapata",
  "190353": "Nankais)",
  "210350": "Puerto El Carmen del Putumayo",
  "220150": "El Coca (puerto Francisco de Orellana)",
};
function matchesGeo(row: GeoRow, option: Option) {
  return (
    row.codigo === option.id ||
    fold(row.nombre) === fold(option.name) ||
    fold(row.nombre) === fold(parishAliases[option.id] || option.name)
  );
}
function matchGeo(rows: GeoRow[], option: Option | undefined, label: string) {
  if (!option) throw new Error(`Selecciona ${label}.`);
  const found = rows.find((row) => matchesGeo(row, option));
  if (!found)
    throw new Error(
      `El servicio no reconoce ${label}: ${option.name}. Revisa la selección.`,
    );
  return found.id;
}

interface LocationCatalog {
  data?: { provincia_id: number; canton_id: number; parishes: GeoRow[] };
  pending?: Promise<void>;
  error?: string;
}
const locationCatalogs = new Map<string, LocationCatalog>();

export function locationParishes(local: Local) {
  const province = geography.find((row) => row.id === local.provinceId);
  const canton = province?.cantons.find((row) => row.id === local.cantonId);
  const catalog = locationCatalogs.get(local.cantonId);
  return {
    options:
      canton?.parishes.filter((option) =>
        catalog?.data?.parishes.some((row) => matchesGeo(row, option)),
      ) || [],
    loading: Boolean(canton && (!catalog || catalog.pending)),
    error: catalog?.error,
  };
}

export async function loadLocationCatalog(
  local: Local,
  ctx?: Pick<ControllerContext, "render">,
  retry = false,
) {
  const province = geography.find((row) => row.id === local.provinceId);
  const canton = province?.cantons.find((row) => row.id === local.cantonId);
  if (!province || !canton) return;
  const previous = locationCatalogs.get(canton.id);
  if (previous?.pending) return previous.pending;
  if (previous && !retry) return;
  const catalog: LocationCatalog = {};
  locationCatalogs.set(canton.id, catalog);
  catalog.pending = (async () => {
    try {
      const provincia_id = matchGeo(
        await request<GeoRow[]>("/api/ubicaciones/provincias"),
        province,
        "la provincia",
      );
      const canton_id = matchGeo(
        await request<GeoRow[]>(
          `/api/ubicaciones/provincias/${provincia_id}/cantones`,
        ),
        canton,
        "el cantón",
      );
      const parishes = await request<GeoRow[]>(
        `/api/ubicaciones/cantones/${canton_id}/parroquias`,
      );
      if (!Array.isArray(parishes))
        throw Error("El servidor no devolvió el catálogo de parroquias.");
      catalog.data = { provincia_id, canton_id, parishes };
    } catch (error) {
      catalog.error =
        error instanceof Error
          ? error.message
          : "No se pudieron cargar las parroquias.";
    } finally {
      delete catalog.pending;
      ctx?.render({ focus: false });
    }
  })();
  await catalog.pending;
}

export async function resolveLocation(local: Local) {
  await loadLocationCatalog(local);
  const catalog = locationCatalogs.get(local.cantonId);
  if (!catalog?.data)
    throw Error(catalog?.error || "Selecciona la provincia y el cantón.");
  const { provincia_id, canton_id, parishes } = catalog.data;
  const parish = locationParishes(local).options.find(
    (row) => row.id === local.parishId,
  );
  const parroquia_id = matchGeo(parishes, parish, "la parroquia");
  return { provincia_id, canton_id, parroquia_id };
}

async function bankPayload(bank: BankAccount) {
  return {
    banco_id: await resolveBank(bank.bank),
    numero_cuenta: bank.accountNumber,
    tipo_cuenta: bank.accountType === "Corriente" ? "CORRIENTE" : "AHORROS",
    nombre_titular: bank.holderName,
    ci_ruc: bank.holderId,
    email: bank.bankEmail || null,
  };
}

async function addressPayload(local: Local, ruc: string, main: boolean) {
  if (!local.point)
    throw new Error(`Selecciona la ubicación de ${local.name}.`);
  let previous: Record<string, unknown> = {};
  if (local.addressDetails) {
    try {
      const parsed = JSON.parse(local.addressDetails);
      previous =
        parsed && typeof parsed === "object" && !Array.isArray(parsed)
          ? parsed
          : { texto: local.addressDetails };
    } catch {
      previous = { texto: local.addressDetails };
    }
  }
  return {
    ...(await resolveLocation(local)),
    tipo_direccion: main ? "LOCAL_PRINCIPAL" : "LOCAL_SUCURSAL",
    referencia: local.address,
    latitud: local.point.lat,
    longitud: local.point.lng,
    es_principal: main,
    // shortcut: el servicio no tiene horarios; migrar cuando publique un campo dedicado.
    detalles: JSON.stringify({
      ...previous,
      TiendaBolsillo: {
        version: 1,
        localId: local.id,
        ruc: local.ruc || ruc,
        horarios: local.hours,
        horario_texto: Object.entries(groups)
          .map(([key, label]) => {
            const day = local.hours[key as keyof typeof groups];
            return `${label}: ${day.closed ? "Cerrado" : day.open + " a " + day.close}`;
          })
          .join("; "),
      },
    }),
  };
}

export async function buildSignupBusiness(state: AppState) {
  const journey = state.journey;
  return {
    nombre_comercial: state.business.businessName,
    categoria_ids: await resolveCategoryIds(state.business.activityIds),
    locales: await Promise.all(
      journey.locals.map(async (local, index) => ({
        tipo_local: index ? "SUCURSAL" : "MATRIZ",
        nombre_local: local.name,
        telefonos: [
          {
            tipo_telefono: "PRINCIPAL",
            numero:
              state.business.contactPhone || state.registration.contactPhone,
          },
        ],
        direcciones: [await addressPayload(local, journey.tax.ruc, !index)],
        activo_recibir_solicitudes: true,
      })),
    ),
    cuentas: [await bankPayload(journey.bank)],
  };
}

export function signupDocuments(
  ctx: Pick<ControllerContext, "state" | "localFiles">,
): [string, File][] {
  const files = ctx.localFiles;
  const fields: [string, string][] = [
    ["documento_ruc", "tax.rucDocument"],
    ["documento_cedula_representante", "tax.selfie"],
    ["documento_cert_bancario", "bank.bankCertificate"],
    ...photoKeys.map((key): [string, string] => [
      "documento_fotos_establecimiento",
      `locals.0.photos.${key}`,
    ]),
  ];
  if (
    ctx.state().journey.tax.personType === "Persona jurídica" &&
    ctx.state().journey.tax.appointment
  )
    fields.push(["documento_nombramiento", "tax.appointment"]);
  return fields.map(([field, path]) => {
    const file = files[path];
    if (!file)
      throw new Error(
        "Vuelve a adjuntar los documentos del registro. El navegador necesita los archivos originales para enviarlos.",
      );
    return [field, file];
  });
}

export async function registerAdditionalBank(
  ctx: ControllerContext,
  bank: BankAccount,
) {
  const file = ctx.localFiles["bankEditor.bankCertificate"];
  if (!file) throw Error("Adjunta el certificado bancario original.");
  const body = new FormData();
  body.set("payload", JSON.stringify(await bankPayload(bank)));
  body.append("documento_cert_bancario", file, file.name);
  const result = await request<{ id: number; estado: string }>(
    "/api/cuentas/verificacion",
    { method: "POST", body },
  );
  if (!Number.isSafeInteger(result.id) || typeof result.estado !== "string")
    throw Error("El servidor no confirmó la cuenta bancaria.");
}

export async function submitIdentityUpdate(ctx: ControllerContext) {
  const state = ctx.state(),
    id = state.currentUser?.providerId;
  if (!id) throw Error("Inicia sesión para enviar la solicitud.");
  const tax = state.journey.tax,
    bank = await bankPayload(state.journey.bank);
  const payload = {
    pre_ruc: tax.ruc,
    pre_cedula:
      tax.personType === "Persona natural"
        ? tax.ruc.slice(0, 10)
        : tax.representativeId,
    pre_razon_social:
      tax.personType === "Persona natural"
        ? [tax.firstName, tax.secondName, tax.lastName, tax.maternalName]
            .filter(Boolean)
            .join(" ") || tax.legalName
        : tax.legalName,
    pre_tipo_persona: tax.personType === "Persona natural" ? "N" : "J",
    pre_fecha_inicio_actividad_comercial: tax.activityStart,
    primer_nombre_representante:
      tax.personType === "Persona natural"
        ? tax.firstName
        : tax.representativeFirstName,
    segundo_nombre_representante:
      tax.personType === "Persona natural"
        ? tax.secondName
        : tax.representativeSecondName,
    apellido_paterno_representante:
      tax.personType === "Persona natural"
        ? tax.lastName
        : tax.representativeLastName,
    apellido_materno_representante:
      tax.personType === "Persona natural"
        ? tax.maternalName
        : tax.representativeMaternalName,
    fecha_nacimiento_representante:
      tax.personType === "Persona natural"
        ? tax.birthDate
        : tax.representativeBirthDate,
    sexo_representante:
      (tax.personType === "Persona natural"
        ? tax.gender
        : tax.representativeGender) === "Masculino"
        ? "M"
        : "F",
    ...Object.fromEntries(
      Object.entries(bank).map(([key, value]) => ["cuenta_" + key, value]),
    ),
  };
  const body = new FormData();
  body.set("payload", JSON.stringify(payload));
  for (const [key, file] of signupDocuments(ctx))
    body.append(
      key === "documento_cedula_representante" ? "documento_cedula" : key,
      file,
      file.name,
    );
  for (const local of state.journey.locals.slice(0, 1)) {
    if (!local.serverId || !local.addressId)
      throw Error(
        "Actualiza tu sesión para recuperar la dirección del local antes de enviar cambios.",
      );
  }
  const result = await request<IdentityResponse>(
    `/api/identity-updates/provider/${id}`,
    { method: "POST", body },
  );
  if (
    !result.id ||
    !["PENDIENTE", "APROBADO", "RECHAZADO"].includes(result.estado)
  )
    throw Error("El servidor no confirmó la recepción de la solicitud.");
  state.journey.submitted = structuredClone({
    business: state.business,
    tax,
    locals: state.journey.locals,
    bank: state.journey.bank,
    extraBanks: state.journey.extraBanks,
  });
  for (const local of state.journey.locals.slice(0, 1))
    await request(`/api/addresses/${local.addressId}`, {
      method: "PUT",
      body: JSON.stringify(
        await addressPayload(local, tax.ruc, local.id === "matriz"),
      ),
    });
}

export async function loadRegistrationStatus(ctx: ControllerContext) {
  const state = ctx.state();
  if (!state.currentUser) return;
  const rows = await request<IdentityResponse[]>(
    "/api/identity-updates/my/provider",
  );
  if (!Array.isArray(rows))
    throw Error("El servidor no devolvió el estado del registro.");
  const latest = [...rows].sort((a, b) => b.id - a.id)[0];
  const status = latest
    ? (
        {
          PENDIENTE: "submitted",
          APROBADO: "approved",
          RECHAZADO: "rejected",
        } as const
      )[latest.estado]
    : state.currentUser.providerState === "ACTIVO"
      ? "approved"
      : "incomplete";
  if (!status) throw Error("El estado recibido no es válido.");
  const previousStatus = state.verification.status;
  state.verification.status = status;
  state.verification.revision = latest?.id || 0;
  state.verification.files =
    latest?.documentos
      ?.map((file) => file.nombre_archivo)
      .filter((name) => typeof name === "string") || [];
  state.journey.reviewNote = latest?.motivo_rechazo || "";
  if (status === "approved")
    state.verification.approved = structuredClone(state.journey.tax);
  if (status === "approved" && previousStatus !== status)
    ctx.openDialog(
      "Documentos aprobados",
      '<p>Tu documentación fue aprobada. Consulta los planes para continuar.</p><a class="button" href="#suscripciones">Ver Planes y Precios</a>',
    );
}

export async function loadStores(ctx: ControllerContext) {
  const response = await request<Page<StoreRow>>(
    "/api/stores/?page=1&limit=100",
  );
  if (!Array.isArray(response.items))
    throw Error("No se pudieron consultar los locales.");
  const locals: Local[] = [];
  for (const store of response.items) {
    const local = emptyLocal(
      store.tipo_local === "MATRIZ" ? "matriz" : "sucursal-" + store.id,
    );
    local.serverId = store.id;
    local.name = store.nombre_local || local.name;
    const addresses = await request<Page<AddressRow>>(
      `/api/addresses/?local_proveedor_id=${store.id}&page=1&limit=100`,
    );
    const address = addresses.items?.[0];
    if (address) {
      local.addressId = address.id;
      local.addressDetails = address.detalles || "";
      local.address = address.referencia || "";
      const lat = Number(address.latitud),
        lng = Number(address.longitud);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lng) <= 180
      )
        local.point = { lat, lng };
      const province = address.provincia
        ? geography.find((p) => matchesGeo(address.provincia!, p))
        : undefined;
      const canton = address.canton
        ? province?.cantons.find((c) => matchesGeo(address.canton!, c))
        : undefined;
      const parish = address.parroquia
        ? canton?.parishes.find((p) => matchesGeo(address.parroquia!, p))
        : undefined;
      local.provinceId = province?.id || "";
      local.cantonId = canton?.id || "";
      local.parishId = parish?.id || "";
      try {
        const saved = JSON.parse(address.detalles || "").TiendaBolsillo;
        if (
          saved?.horarios &&
          Object.keys(groups).every(
            (key) =>
              typeof saved.horarios[key]?.closed === "boolean" &&
              typeof saved.horarios[key]?.open === "string" &&
              typeof saved.horarios[key]?.close === "string",
          )
        )
          local.hours = saved.horarios;
        if (typeof saved?.ruc === "string") local.ruc = saved.ruc;
      } catch {}
    }
    const draft = ctx.state().journey.locals.find((l) => l.id === local.id);
    if (draft) local.photos = draft.photos;
    locals.push(local);
  }
  if (locals.length) {
    ctx.state().journey.locals = locals.sort((a, b) =>
      a.id === "matriz" ? -1 : b.id === "matriz" ? 1 : 0,
    );
    await loadLocationCatalog(ctx.state().journey.locals[0]);
  }
}
