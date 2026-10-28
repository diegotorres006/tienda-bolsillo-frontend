// Ofrece la copia del estado y comprobaciones básicas de texto y correo.

// El estado clonado contiene metadatos de adjuntos, no los archivos originales.
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
export const has = (value: unknown) =>
  typeof value === "string" && value.trim().length > 0;
export const email = (value: unknown) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
