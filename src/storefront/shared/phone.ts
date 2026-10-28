// Comparte la regla del celular de contacto entre registro y edición del perfil.
export function contactPhoneError(value: string | undefined): string {
  return /^09\d{8}$/.test(value || "")
    ? ""
    : "Introduce un celular de 10 dígitos que empiece por 09.";
}
