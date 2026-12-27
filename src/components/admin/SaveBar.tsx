'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Button, buttonVariants } from '@/components/ui/button'
import { usePublication } from '@/hooks/usePublication'
import { useGoToField } from '@/hooks/useGoToField'
import { setPublication } from '@/lib/publication-store'
import { barState, pendingDetail } from '@/lib/save-bar'

type Props = {
  dirty?: boolean
  formId?: string // el formulario que guarda «Guardar cambios», aunque la barra esté fuera de él
  onDiscard?: () => void
  saving?: boolean
  busy?: boolean // subidas en curso: ni guardar ni descartar
}

const noSubscription = () => () => {}

// Barra al pie del marco (se dibuja en `#save-bar`, fuera del área con scroll).
export function SaveBar({ dirty = false, formId, onDiscard, saving = false, busy = false }: Props) {
  const slot = useSyncExternalStore(noSubscription, () => document.getElementById('save-bar'), () => null)
  const { isAdmin, publication, issues, issuesState, saveError, dialogs } = usePublication()
  const goToField = useGoToField()
  const box = useRef<HTMLDivElement>(null)
  // Un fallo de una pantalla no se arrastra a otra.
  useEffect(() => () => setPublication({ saveError: null }), [])
  if (!slot) return null

  const state = barState({ dirty, isAdmin, publication })
  const alert = dialogs ? null : saveError // con un diálogo abierto, el aviso va dentro de él
  // El botón pulsado desaparece o se deshabilita: el foco queda en la barra.
  const keepFocus = () => box.current?.focus()
  const first = issues.flatMap((issue) => issue.locations.map((location) => ({ location, path: issue.path })))[0]
  const detail = state === 'pending' ? pendingDetail(issuesState, issues.length) : null
  const text = {
    unsaved: 'Tenés cambios sin guardar',
    saved: 'Guardado',
    checking: 'Comprobando tu web…',
    pending: 'Guardado, pero todavía no se ve en tu web',
    up_to_date: 'Tu web está al día',
  }

  return createPortal(
    <div ref={box} tabIndex={-1} role="region" aria-label="Guardar y publicar" className={state || alert ? 'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border bg-card px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8' : ''}>
      <div role="status" className="min-w-0 flex-1 basis-52 text-sm font-medium text-foreground">
        {state && <p>{text[state]}</p>}
        {detail?.text && <p className="text-xs font-normal text-muted-foreground">{detail.text}</p>}
      </div>
      {alert && <p role="alert" className="order-first w-full text-sm font-medium text-destructive">{alert}</p>}
      {state === 'unsaved' && (
        <div className="flex flex-1 gap-2 sm:flex-none">
          <Button type="button" variant="ghost" disabled={saving || busy} onClick={() => { keepFocus(); setPublication({ saveError: null }); onDiscard?.() }}>Descartar</Button>
          <Button type="submit" form={formId} className="flex-1" disabled={saving || busy} onClick={() => { keepFocus(); setPublication({ saveError: null }) }}>{saving ? 'Guardando…' : 'Guardar cambios'}</Button>
        </div>
      )}
      {detail?.action && (detail.action === 'missing' && first ? (
        <Button type="button" variant="outline" onClick={() => goToField(first.location, first.path)}>Ver qué falta</Button>
      ) : (
        <Link href="/admin/publicar" className={buttonVariants()}>Publicar mis cambios</Link>
      ))}
    </div>,
    slot,
  )
}
