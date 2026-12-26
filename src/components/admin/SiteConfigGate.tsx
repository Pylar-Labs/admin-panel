'use client'

import { Fragment } from 'react'
import { AlertCircle } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { useSiteLoad } from '@/hooks/useSiteLoad'
import { getSiteConfig } from '@/lib/supabase/queries'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { LoadStatus } from '@/components/admin/LoadStatus'
import type { SiteConfig } from '@/types/database'

// Muestra la sección solo con la configuración de ESTE sitio bien leída (null = sin fila). Al cambiar de sitio, la sección
// se monta de nuevo: su estado inicial sale de `config` y guarda en el `siteId` que recibe.
export function SiteConfigGate({ children }: { children: (siteId: string, config: SiteConfig | null) => React.ReactNode }) {
  const { siteId, loading } = useUser()
  const { state, retry } = useSiteLoad(siteId, getSiteConfig)

  if (!loading && !siteId) {
    return (
      <Alert className="max-w-xl">
        <AlertCircle />
        <AlertDescription>Tu cuenta no tiene un sitio asignado. Escribile a la agencia.</AlertDescription>
      </Alert>
    )
  }

  if (state.status === 'error') {
    return <LoadStatus error={{ what: 'los datos de tu sitio', onRetry: retry }} />
  }

  if (state.status === 'loading' || !siteId) {
    return <LoadStatus />
  }

  return <Fragment key={siteId}>{children(siteId, state.data)}</Fragment>
}
