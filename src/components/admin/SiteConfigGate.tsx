'use client'

import { Fragment } from 'react'
import { AlertCircle } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { useSiteLoad } from '@/hooks/useSiteLoad'
import { getSiteConfig } from '@/lib/supabase/queries'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
    return (
      <Alert variant="destructive" className="max-w-xl">
        <AlertCircle />
        <AlertTitle>No pudimos cargar los datos de tu sitio</AlertTitle>
        <AlertDescription>
          <p>Revisá tu conexión y probá de nuevo.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={retry}>Reintentar</Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (state.status === 'loading' || !siteId) {
    return <p role="status" className="text-sm text-muted-foreground">Cargando…</p>
  }

  return <Fragment key={siteId}>{children(siteId, state.data)}</Fragment>
}
