'use client'

import { useUser } from '@/hooks/useUser'
import { useSiteLoad } from '@/hooks/useSiteLoad'
import { getSiteConfig } from '@/lib/supabase/queries'
import { CONTRACTS } from '@/lib/contract/contract.generated'
import type { SiteTemplate } from '@/types/database'

// Template del sitio que se está editando (el del cliente elegido, si mira el admin). Ausente o nulo = landing.
// Solo para menú y etiquetas: null mientras no se sabe (cargando o error). Lo que edita datos usa `SiteConfigGate`.
export function useSiteTemplate(): { template: SiteTemplate | null } {
  const { siteId } = useUser()
  const { state } = useSiteLoad(siteId, getSiteConfig)
  return { template: state.status === 'ready' ? state.data?.template ?? 'landing' : null }
}

// Contrato del template. Solo portfolio tiene el suyo por ahora; el resto, el de la landing.
// shortcut: se tipa como el de landing; las claves que portfolio no tiene (servicios, testimonios, logo) no se leen en sus pantallas. Al sumar templates, tipar por template.
export const contractFor = (template: SiteTemplate) =>
  (template === 'portfolio' ? CONTRACTS.portfolio : CONTRACTS.landing) as unknown as typeof CONTRACTS.landing
