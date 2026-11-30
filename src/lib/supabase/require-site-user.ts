import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { checkSiteUser } from '@/lib/auth/guards'

// Para acciones de servidor que llama el CLIENTE sobre SU sitio. El sitio sale SOLO de app_metadata de la sesión
// (nunca de un parámetro ni de user_metadata, que el usuario puede editar). Se llama al empezar CADA acción.
// La decisión vive en `checkSiteUser` (con test).
export async function requireSiteUser(): Promise<{ ok: true; siteId: string; userId: string } | { ok: false; message: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return checkSiteUser(user)
}
