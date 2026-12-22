'use client'

import { useUser } from '@/hooks/useUser'
import { useSiteLoad } from '@/hooks/useSiteLoad'
import { getSiteConfig } from '@/lib/supabase/queries'
import type { SitePlan, SiteTemplate } from '@/types/database'

// Template del sitio que se está editando (el del cliente elegido, si mira el admin). Ausente o nulo = landing.
// Solo para menú y etiquetas: null mientras no se sabe (cargando o error). Lo que edita datos usa `SiteConfigGate`.
export function useSiteTemplate(): { template: SiteTemplate | null; plan: SitePlan | null } {
  const { siteId } = useUser()
  const { state } = useSiteLoad(siteId, getSiteConfig)
  if (state.status !== 'ready') return { template: null, plan: null }
  return { template: state.data?.template ?? 'landing', plan: state.data?.plan ?? null }
}
