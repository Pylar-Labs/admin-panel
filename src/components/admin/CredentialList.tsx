'use client'

import { useId } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { LimitedField } from '@/components/admin/LimitedField'
import { isOverMaxItems, type TextLimit } from '@/lib/contract/limits'
import type { CredentialRow } from '@/lib/professional'

type Props = {
  legend: string // «Formación», «Experiencia»
  noun: string // para los botones: «formación», «experiencia»
  items: CredentialRow[]
  onChange: (items: CredentialRow[]) => void
  max: number
  limits: Record<keyof CredentialRow, TextLimit>
}

const FIELDS: { key: keyof CredentialRow; label: string }[] = [
  { key: 'title', label: 'Título o cargo (obligatorio)' },
  { key: 'place', label: 'Institución o lugar (opcional)' },
  { key: 'period', label: 'Período (opcional), por ejemplo «2008-2013»' },
]

// Lista de formación o experiencia del template profesional: se agrega y se quita como las cifras.
export function CredentialList({ legend, noun, items, onChange, max, limits }: Props) {
  const id = useId()
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{legend} (opcional, hasta {max})</legend>
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-2 rounded-lg border p-3">
          <div className="min-w-0 flex-1 space-y-2">
            {FIELDS.map(({ key, label }) => (
              <div key={key} className="space-y-1">
                <Label htmlFor={`${id}-${i}-${key}`}>{label}</Label>
                <LimitedField id={`${id}-${i}-${key}`} value={item[key]} onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, [key]: v } : x)))} limit={limits[key]} />
              </div>
            ))}
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label={`Quitar ${noun} ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>
            <Trash2 size={15} />
          </Button>
        </div>
      ))}
      {isOverMaxItems(items.length, max) && (
        <p className="text-xs text-destructive">Máximo {max}: se guardan igual, pero hay que dejar {max} para publicar.</p>
      )}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, { title: '', place: '', period: '' }])}>
        <Plus size={14} /><span className="ml-1">Agregar {noun}</span>
      </Button>
    </fieldset>
  )
}
