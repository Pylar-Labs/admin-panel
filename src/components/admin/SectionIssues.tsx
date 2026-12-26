'use client'

import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { usePublication } from '@/hooks/usePublication'
import { useGoToField } from '@/hooks/useGoToField'
import { anchorFor } from '@/lib/save-bar'
import { errorsForSection, type Section } from '@/lib/publish/locate-errors'

// Problemas de lo ya guardado de esta sección respecto del contrato de la web (RF-12). No bloquea nada: guardar siempre
// funciona; la lista completa de lo que impide publicar está en «Publicar». Sin consulta (la agencia) no muestra nada.
export function SectionIssues({ section }: { section: Section }) {
  const issues = errorsForSection(usePublication().issues, section)
  const goToField = useGoToField()

  if (issues.length === 0) return null
  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>Con lo que tenés guardado, esta sección todavía no se puede publicar</AlertTitle>
      <AlertDescription>
        <ul className="mt-1 space-y-2">
          {issues.map((e, i) => (
            <li key={i}>
              {e.message}
              <span className="flex flex-wrap gap-2">
                {e.locations.filter((l) => l.section === section && anchorFor(l, e.path)).map((l, j) => (
                  <Button key={j} type="button" variant="link" className="px-0" aria-label={`Completar: ${l.field}${l.item ? ` (${l.item})` : ''}`} onClick={() => goToField(l, e.path)}>
                    Completar{l.item ? ` ${l.item}` : ''}
                  </Button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}
