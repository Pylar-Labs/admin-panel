'use client'

import { useEffect, useState } from 'react'
import { getProducts } from '@/lib/supabase/queries'

// ¿Hay que mostrar el catálogo? Solo Esencial consulta: lo ve mientras le queden productos activos; si la lectura falla,
// también. null = todavía no se sabe. Se vuelve a consultar al cambiar `path`, sin borrar lo que ya se sabía.
export function useCatalogShown(siteId: string | null, plan: string | null | undefined, path?: string): boolean | null {
  const [result, setResult] = useState<{ siteId: string; shown: boolean } | null>(null)

  useEffect(() => {
    if (!siteId || plan !== 'esencial') return
    let cancelled = false
    getProducts(siteId).then(
      (products) => { if (!cancelled) setResult({ siteId, shown: products.some((p) => p.active === true) }) },
      () => { if (!cancelled) setResult({ siteId, shown: true }) },
    )
    return () => {
      cancelled = true
    }
  }, [siteId, plan, path])

  if (plan !== 'esencial') return true
  return result && result.siteId === siteId ? result.shown : null
}
