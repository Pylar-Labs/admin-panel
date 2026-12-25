// Registro de fallos del servidor. Solo nombre, mensaje y `cause.code`: nunca el objeto. Los TypeError de `fetch`
// pueden citar la URL (el enlace de despliegue es secreto) o la cabecera con el token, y los SyntaxError parte de la
// respuesta: de esos se omite el mensaje.
export function logFailure(step: string, siteId: string, e: unknown) {
  const { name, message, cause } = e instanceof Error ? e : new Error('valor no-Error lanzado')
  const safe = (name !== 'TypeError' && name !== 'SyntaxError') || message === 'fetch failed'
  const code = name === 'TypeError' ? (cause as { code?: string } | undefined)?.code : undefined
  console.error(`[${step}] site=${siteId} ${name}: ${safe ? message : '(mensaje omitido)'}${code ? ` (${code})` : ''}`)
}
