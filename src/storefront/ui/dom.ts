// Centraliza la búsqueda de elementos y la lectura tipada de los formularios.

export function findElement<T extends HTMLElement = HTMLElement>(
  id: string,
): T | null {
  return document.getElementById(id) as T | null;
}
export function requireElement<T extends HTMLElement = HTMLElement>(
  id: string,
): T {
  const element = findElement<T>(id);
  if (!element) throw new Error(`Falta el elemento de interfaz: ${id}`);
  return element;
}
export type FormControl =
  HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
export function isFormControl(value: EventTarget | null): value is FormControl {
  return (
    value instanceof HTMLInputElement ||
    value instanceof HTMLSelectElement ||
    value instanceof HTMLTextAreaElement
  );
}
export function formValues(form: HTMLFormElement): Record<string, string> {
  return Object.fromEntries(
    [...new FormData(form)].filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}
export function formField<T extends FormControl = FormControl>(
  form: HTMLFormElement,
  name: string,
): T {
  const field = form.elements.namedItem(name);
  if (!isFormControl(field instanceof HTMLElement ? field : null))
    throw new Error(`Falta el campo: ${name}`);
  return field as T;
}
