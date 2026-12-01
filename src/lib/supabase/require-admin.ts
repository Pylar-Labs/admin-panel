import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { checkAdmin } from '@/lib/auth/guards'

// Se llama al empezar CADA acción de servidor: las acciones se pueden invocar por fuera de la interfaz.
// getUser() valida el token con Supabase (no se confía en la cookie sola). La decisión vive en `checkAdmin` (con test).
export async function requireAdmin(): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return checkAdmin(user)
}
