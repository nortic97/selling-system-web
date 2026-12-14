/**
 * Convierte un texto a Title Case (primera letra de cada palabra en mayúscula).
 * Útil para mostrar nombres almacenados en minúsculas.
 */
export function titleCase(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .replace(/(?:^|\s)\S/g, (char) => char.toUpperCase());
}
