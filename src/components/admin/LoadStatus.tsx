'use client'

import { useRef } from 'react'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

// Lo que se ve mientras no hay datos que editar: la silueta, o el error con «Reintentar» si se pasa `onRetry`.
export function LoadStatus({ error }: { error?: { what: string; onRetry: () => void } }) {
  // «Reintentar» desaparece al pulsarlo: el foco pasa al contenido y, si vuelve a fallar, regresa al botón.
  const retried = useRef(false)
  const refocus = (button: HTMLElement | null) => {
    if (!button || !retried.current) return
    retried.current = false
    button.focus()
  }
  function retry(onRetry: () => void) {
    retried.current = true
    document.querySelector('main')?.focus()
    onRetry()
  }

  if (error) {
    return (
      <Alert variant="destructive" className="max-w-xl">
        <AlertCircle />
        <AlertTitle>No pudimos cargar {error.what}</AlertTitle>
        <AlertDescription>
          <p>No se cambió nada de lo que tenías. Revisá tu conexión y probá de nuevo.</p>
          <Button ref={refocus} variant="outline" size="sm" className="mt-2" onClick={() => retry(error.onRetry)}>Reintentar</Button>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div role="status" className="max-w-2xl">
      <span className="sr-only">Cargando…</span>
      <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse">
        <div className="h-7 w-44 rounded-lg bg-border" />
        <div className="h-24 rounded-xl bg-border" />
        <div className="h-24 rounded-xl bg-border" />
        <div className="h-24 rounded-xl bg-border" />
      </div>
    </div>
  )
}
