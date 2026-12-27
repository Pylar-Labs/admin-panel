'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { getSectionIssues, getStatus } from '@/app/admin/publicar/actions'
import { EMPTY_PUBLICATION, getPublication, markSaved, setPublication, subscribePublication } from '@/lib/publication-store'

export const usePublication = () => useSyncExternalStore(subscribePublication, getPublication, () => EMPTY_PUBLICATION)

// Consulta el estado al entrar y tras cada cambio guardado. Sin sondeo. La agencia (D1) no consulta.
// Se usa UNA sola vez, en el marco del admin.
export function usePublicationSync(siteId: string | null, isAdmin: boolean) {
  const { version } = usePublication()
  const pathname = usePathname()

  // «Publicando» puede haber terminado: se vuelve a mirar al cambiar de pantalla.
  useEffect(() => {
    if (getPublication().publication === 'publishing') markSaved()
  }, [pathname])

  useEffect(() => {
    if (isAdmin || !siteId) {
      setPublication({ isAdmin, publication: null, issues: [], issuesState: 'loading' })
      return
    }
    setPublication({ isAdmin: false })
    let cancelled = false
    // Sin el segundo manejador quedaría un error de consola al cerrar sesión.
    getStatus().then(
      (r) => { if (!cancelled) setPublication({ publication: r.ok ? r.status.publication : 'unknown' }) },
      () => { if (!cancelled) setPublication({ publication: 'unknown' }) },
    )
    const noIssues = () => { if (!cancelled) setPublication({ issues: [], issuesState: 'failed' }) }
    getSectionIssues().then((r) => {
      if (!r.ok) return noIssues()
      if (!cancelled) setPublication({ issues: r.issues, issuesState: 'ok' })
    }, noIssues)
    return () => { cancelled = true }
  }, [siteId, isAdmin, version])
}
