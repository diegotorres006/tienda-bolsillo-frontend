// Convierte los horarios del formulario entre el selector AM/PM y el formato de 24 horas.

import type { Local } from "../../domain/types.ts";

export function hoursError(hours: Local["hours"]): string | undefined {
  const days = ["week", "saturday", "sunday", "holiday"] as const;
  if (!days.some((day) => hours[day] && !hours[day].closed))
    return "Abre al menos un grupo de días.";
  for (const day of days) {
    const entry = hours[day];
    if (!entry)
      return "Completa el horario de cada grupo de días o marca Cerrado.";
    if (
      !entry.closed &&
      (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(entry.open) ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(entry.close) ||
        entry.open >= entry.close)
    )
      return "El horario de apertura debe ser anterior al cierre, entre 00:00 y 23:59.";
  }
}

export function timeParts(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return { hour: "", minute: "", period: "AM" };
  const hour = Number(match[1]);
  return {
    hour: String(hour % 12 || 12).padStart(2, "0"),
    minute: match[2],
    period: hour >= 12 ? "PM" : "AM",
  };
}

export function timeValue(
  hour: string,
  minute: string,
  period: string,
): string {
  if (
    !/^(0[1-9]|1[0-2])$/.test(hour) ||
    !/^[0-5]\d$/.test(minute) ||
    !/^(AM|PM)$/.test(period)
  )
    return "";
  // Las 12 AM son 00 horas; las 12 PM conservan las 12 horas.
  const hours = (Number(hour) % 12) + (period === "PM" ? 12 : 0);
  return String(hours).padStart(2, "0") + ":" + minute;
}
