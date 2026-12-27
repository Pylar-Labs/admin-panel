// Decisión de carga de los datos de un sitio: solo se puede editar y guardar en «ready».
export function unwrapRead<T>({ data, error }: { data: T | null; error: { message: string } | null }): T | null {
  if (error) throw new Error(error.message)
  return data
}

export type LoadResult<T> = { key: string; ok: true; data: T } | { key: string; ok: false }
export type LoadState<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T }

// `key` identifica el pedido actual (sitio + intento): una respuesta de otro pedido no cuenta.
export function loadState<T>(key: string | null, result: LoadResult<T> | null): LoadState<T> {
  if (!key || result?.key !== key) return { status: 'loading' }
  return result.ok ? { status: 'ready', data: result.data } : { status: 'error' }
}

// Listas que se releen tras guardar (`data` nulo = la lectura falló): un fallo no borra lo ya leído ni pasa por «vacío».
export function afterRead<T>(previous: LoadState<T>, data: T | null): LoadState<T> {
  if (data !== null) return { status: 'ready', data }
  return previous.status === 'ready' ? previous : { status: 'error' }
}

// Error de una escritura: nunca vacío. Un 500 sin mensaje no puede pasar por guardado.
export const writeError = (error: { message?: string } | null): string | null => (error ? error.message || 'Error al guardar' : null)
