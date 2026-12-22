'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { loadState, type LoadResult } from '@/lib/site-load'

// El intento es común a todos los que leen: «Reintentar» en una sección actualiza también el menú y la cabecera.
let attempts = 0
const listeners = new Set<() => void>()
const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  return () => { listeners.delete(onChange) }
}
const retry = () => {
  attempts++
  listeners.forEach((onChange) => onChange())
}

// Lee algo del sitio y dice si se puede usar. `read` tiene que ser estable (función de módulo).
export function useSiteLoad<T>(siteId: string | null, read: (siteId: string) => Promise<T>) {
  const attempt = useSyncExternalStore(subscribe, () => attempts, () => 0)
  const [result, setResult] = useState<LoadResult<T> | null>(null)
  const key = siteId ? `${siteId}#${attempt}` : null

  useEffect(() => {
    if (!siteId || !key) return
    let cancelled = false
    read(siteId).then(
      (data) => { if (!cancelled) setResult({ key, ok: true, data }) },
      () => { if (!cancelled) setResult({ key, ok: false }) },
    )
    return () => {
      cancelled = true
    }
  }, [siteId, key, read])

  return { state: loadState(key, result), retry }
}
