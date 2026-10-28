// Conserva los tipos de las claves al recorrer objetos del modelo.

export function typedKeys<T extends object>(
  value: T,
): Array<Extract<keyof T, string>> {
  return Object.keys(value) as Array<Extract<keyof T, string>>;
}
export function typedEntries<T extends object>(
  value: T,
): Array<
  {
    [K in Extract<keyof T, string>]: [K, T[K]];
  }[Extract<keyof T, string>]
> {
  return Object.entries(value) as Array<
    {
      [K in Extract<keyof T, string>]: [K, T[K]];
    }[Extract<keyof T, string>]
  >;
}
