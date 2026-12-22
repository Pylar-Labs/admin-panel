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
