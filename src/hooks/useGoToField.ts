'use client'

import { usePathname, useRouter } from 'next/navigation'
import { anchorFor, dialogFieldFor } from '@/lib/save-bar'
import type { Location } from '@/lib/publish/locate-errors'

// Enfoca el elemento en cuanto exista (la sección de destino puede estar cargando todavía) y luego ejecuta `then`.
export function focusWhenReady(id: string, block: ScrollLogicalPosition = 'center', then?: (element: HTMLElement) => void) {
  const focus = () => {
    const element = document.getElementById(id)
    if (!element) return false
    element.scrollIntoView({ block })
    element.focus({ preventScroll: true })
    then?.(element)
    return true
  }
  if (focus()) return
  const observer = new MutationObserver(() => { if (focus()) observer.disconnect() })
  observer.observe(document.body, { childList: true, subtree: true })
  setTimeout(() => observer.disconnect(), 10_000)
}

// Campo que tiene que recibir el foco al abrirse el diálogo de un elemento.
let pendingField: string | null = null

// Para `initialFocus` de esos diálogos; sin campo pendiente, el foco de siempre.
export function dialogFocus() {
  const element = pendingField ? document.getElementById(pendingField) : null
  pendingField = null
  return element ?? true
}

export function useGoToField() {
  const router = useRouter()
  const pathname = usePathname()
  return (location: Location, path: string) => {
    const target = `/admin/${location.section}`
    const id = anchorFor(location, path)
    if (pathname !== target) router.push(target, { scroll: false })
    if (!id) return
    pendingField = location.source ? dialogFieldFor(location.field, location.section) : null
    // En una lista, el ancla es «Editar»: se pulsa para abrir el diálogo del elemento.
    focusWhenReady(id, 'center', location.source ? (edit) => edit.click() : undefined)
  }
}
