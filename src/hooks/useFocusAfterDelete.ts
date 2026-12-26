'use client'

import { useRef } from 'react'

// Al borrar desde un diálogo, el botón que lo abrió desaparece: el foco va a «Agregar». Al cancelar vuelve donde estaba.
export function useFocusAfterDelete() {
  const addRef = useRef<HTMLButtonElement>(null)
  const deleted = useRef(false)
  return {
    addRef,
    markDeleted: () => { deleted.current = true },
    finalFocus: () => {
      const removed = deleted.current
      deleted.current = false
      return removed ? addRef.current : true
    },
  }
}
