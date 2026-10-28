// Valida el tipo y el tamaño de los adjuntos antes de enviarlos.

export function fileError(
  file: {
    type: string;
    size: number;
  },
  kind: string,
) {
  const types =
    kind === "photo"
      ? ["image/jpeg", "image/png"]
      : ["application/pdf", "image/jpeg", "image/png"];
  if (!types.includes(file.type))
    return kind === "photo"
      ? "Elige una imagen JPG o PNG."
      : "Elige un PDF, JPG o PNG.";
  if (file.size <= 0) return "El archivo está vacío.";
  if (file.size > 10 * 1024 * 1024) return "El límite es 10 MB por archivo.";
  return "";
}
