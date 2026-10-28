export interface BankCatalog {
  id: number;
  nombre_banco: string;
  tipo_entidad: string;
  estado: string;
}
export const bankCatalog: BankCatalog[] = [];
export const institutionGroups: {
  type: string;
  label: string;
  names: string[];
}[] = [
  { type: "Banco", label: "Bancos", names: [] },
  { type: "Cooperativa", label: "Cooperativas", names: [] },
  { type: "Mutualista", label: "Mutualistas", names: [] },
];

export function setInstitutions(rows: BankCatalog[]) {
  bankCatalog.splice(
    0,
    bankCatalog.length,
    ...rows.filter((row) => row.estado === "ACTIVO"),
  );
  for (const group of institutionGroups)
    group.names = bankCatalog
      .filter(
        (row) =>
          row.tipo_entidad.toLocaleLowerCase("es") ===
          group.type.toLocaleLowerCase("es"),
      )
      .map((row) => row.nombre_banco);
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/\s+/g, " ")
    .trim();

export function institutionType(name: string | undefined) {
  const target = fold(name || "");
  if (!target) return "";
  return (
    institutionGroups.find((group) =>
      group.names.some((value) => fold(value) === target),
    )?.type || ""
  );
}
