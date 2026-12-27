'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

// «Salir» está en la cabecera y en el menú móvil.
export function useSignOut() {
  const router = useRouter()

  return async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }
}
