// Qué muestra la pantalla Publicar (módulo puro).
import type { PublishResult, Status } from './publish.ts'

// El aviso del último intento se oculta cuando el estado ya lo dice o lo contradice.
export function visibleResult(result: PublishResult, status: Status | undefined): PublishResult | null {
  if (result.status === 'saved') return null
  const final = status === 'published' || status === 'deploy_failed'
  return final && (result.status === 'busy' || result.status === 'deploy_failed') ? null : result
}

export const formatPublishedAt = (iso: string) => new Date(iso).toLocaleString('es-AR', { hourCycle: 'h23' })
