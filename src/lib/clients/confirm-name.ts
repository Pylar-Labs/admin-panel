// Texto que el administrador escribe para confirmar el borrado de un cliente (spec 006, RF-3 y RF-4).
// Puro y sin dependencias: lo usan la pantalla y las pruebas.

const norm = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()

/** El nombre del negocio, o «eliminar» si no tiene (así confirmar nunca queda habilitado sin escribir nada). */
export function expectedConfirmation(businessName: string): string {
  const name = businessName.trim()
  return name || 'eliminar'
}

/** Ignora mayúsculas, espacios en los extremos y repetidos, y la forma de la letra acentuada; las tildes cuentan. */
export function confirmationMatches(typed: string, expected: string): boolean {
  const t = norm(typed)
  return t !== '' && t === norm(expected)
}
