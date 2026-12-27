import { Check } from 'lucide-react'
import { SERVICE_ICONS } from '@/lib/service-icons'

type Props = { id: string; value: string; icons: readonly string[]; onChange: (value: string) => void }

// Grupo de opciones nativo: se recorre con las flechas y anuncia el nombre. `id` marca la elegida, para enfocarla desde fuera.
export function IconPicker({ id, value, icons, onChange }: Props) {
  // Un valor guardado que ya no está en la lista se muestra y se conserva hasta elegir otro.
  const options = ['', ...(value && !icons.includes(value) ? [value] : []), ...icons]
  return (
    <div role="radiogroup" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="mb-2 text-sm font-medium">Ícono</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((option) => {
          const { name, Icon } = SERVICE_ICONS[option] ?? { name: option ? `${option} (no está en la lista: elegí otro)` : 'Sin elegir', Icon: null }
          const checked = option === value
          return (
            <label key={option} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 py-1 text-sm has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
              <input type="radio" name={id} id={checked ? id : undefined} value={option} checked={checked} onChange={() => onChange(option)} className="sr-only" />
              {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
              <span className="min-w-0 flex-1 break-words">{name}</span>
              {checked && <Check aria-hidden="true" className="size-4 shrink-0" />}
            </label>
          )
        })}
      </div>
    </div>
  )
}
