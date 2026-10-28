// Usa la fecha de Ecuador y calcula las vigencias en UTC.

export const DAY = 86400000;
export const TODAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Guayaquil",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
export function time(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)))
    throw Error("Fecha no válida.");
  const n = Date.parse(date + "T00:00:00Z");
  if (!Number.isFinite(n) || new Date(n).toISOString().slice(0, 10) !== date)
    throw Error("Fecha no válida.");
  return n;
}
export const iso = (n: number) => new Date(n).toISOString().slice(0, 10);
export function endDate(date: string, months: number, days?: number) {
  const n = time(date);
  if (days) return iso(n + days * DAY);
  const d = new Date(n),
    month = d.getUTCMonth() + months;
  // Si el mes tiene menos días, se conserva su último día válido.
  return iso(
    Date.UTC(
      d.getUTCFullYear(),
      month,
      Math.min(
        d.getUTCDate(),
        new Date(Date.UTC(d.getUTCFullYear(), month + 1, 0)).getUTCDate(),
      ),
    ),
  );
}
