// Decisión de las guardas de las acciones de servidor (módulo puro, sin red ni `server-only`, para poder probarla).
// Reciben el usuario que devolvió `supabase.auth.getUser()`. Rol y sitio salen SOLO de app_metadata, nunca de user_metadata.
import { isAdminUser } from './roles.ts'

type GuardUser = { id?: string; app_metadata?: Record<string, unknown> } | null | undefined

const SESSION_EXPIRED = 'Tu sesión venció. Volvé a iniciar sesión.'

export function checkAdmin(user: GuardUser): { ok: true } | { ok: false; message: string } {
  if (!user) return { ok: false, message: SESSION_EXPIRED }
  if (!isAdminUser(user)) return { ok: false, message: 'No tenés permiso para hacer esto.' }
  return { ok: true }
}

export function checkSiteUser(user: GuardUser): { ok: true; siteId: string; userId: string } | { ok: false; message: string } {
  if (!user) return { ok: false, message: SESSION_EXPIRED }
  const siteId = user.app_metadata?.site_id
  if (typeof siteId !== 'string' || !siteId) {
    return { ok: false, message: 'Tu usuario no tiene un sitio asignado. Pedile a la agencia que lo configure.' }
  }
  return { ok: true, siteId, userId: user.id ?? '' }
}
