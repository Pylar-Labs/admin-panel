'use client'

import { useEffect } from 'react'
import { usePublication } from '@/hooks/usePublication'
import { getPublication, setPublication } from '@/lib/publication-store'

// Un diálogo abierto tapa la barra: el fallo de guardar o eliminar se muestra junto a sus botones (lo usa `DialogFooter`).
export function DialogSaveError() {
  const { saveError } = usePublication()

  // Mientras está abierto, la barra calla; al cerrarlo, el aviso se va con él.
  useEffect(() => {
    setPublication({ dialogs: getPublication().dialogs + 1, saveError: null })
    return () => setPublication({ dialogs: getPublication().dialogs - 1, saveError: null })
  }, [])

  if (!saveError) return null
  return <p role="alert" className="order-last w-full text-sm font-medium text-destructive sm:order-first">{saveError}</p>
}
