'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { upsertSiteConfig } from '@/lib/supabase/queries'
import { saveErrorMessage } from '@/lib/utils'
import { examplesFor } from '@/lib/examples'
import { needsFullUrl } from '@/lib/contract/limits'
import { SiteConfigGate } from '@/components/admin/SiteConfigGate'
import { SaveBar } from '@/components/admin/SaveBar'
import { isDirty } from '@/lib/save-bar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { SectionIssues } from '@/components/admin/SectionIssues'
import { AtSign, Globe } from 'lucide-react'
import type { SiteConfig } from '@/types/database'

// El contrato pide la URL completa del perfil. Sin `type="url"` a propósito: el navegador bloquearía el envío y guardar nunca se bloquea.
function UrlField({ id, label, icon, value, onChange, placeholder }: {
  id: string
  label: string
  icon: React.ReactNode
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  const bad = needsFullUrl(value)
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="flex items-center gap-2">{icon} {label}</Label>
      <Input
        id={id}
        inputMode="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? `${id}-hint` : undefined}
      />
      {bad && (
        <p id={`${id}-hint`} className="text-xs text-destructive">
          Pegá la dirección completa del perfil, empezando con https:// (por ejemplo {placeholder}). Se guarda igual, pero hace falta para publicar.
        </p>
      )}
    </div>
  )
}

function RedesForm({ siteId, config }: { siteId: string; config: SiteConfig | null }) {
  const examples = examplesFor(config?.template)
  const [instagram, setInstagram] = useState(config?.instagram ?? '')
  const [facebook, setFacebook] = useState(config?.facebook ?? '')
  const draft = { instagram, facebook }
  const [baseline, setBaseline] = useState(draft) // lo último guardado
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    // Al pegar una URL es común que arrastre espacios; el contrato no admite ninguno.
    const values = { instagram: instagram.trim(), facebook: facebook.trim() }

    startTransition(async () => {
      const { error } = await upsertSiteConfig(siteId, values)
      if (error) {
        toast.error(saveErrorMessage(error))
        return
      }
      setInstagram(values.instagram)
      setFacebook(values.facebook)
      setBaseline(values)
      toast.success('Redes sociales actualizadas')
    })
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Redes sociales</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Estos datos aparecen en el pie de tu sitio web.
        </p>
      </div>

      <SectionIssues section="redes" />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tus perfiles</CardTitle>
          <CardDescription>Pegá la dirección completa de cada perfil (empieza con https://). Si no tenés uno, dejalo vacío.</CardDescription>
        </CardHeader>
        <CardContent>
          <form id="redes-form" onSubmit={handleSubmit} className="space-y-5">
            <UrlField
              id="instagram"
              label="Instagram (dirección del perfil)"
              icon={<AtSign size={15} />}
              value={instagram}
              onChange={setInstagram}
              placeholder={examples.instagram}
            />
            <UrlField
              id="facebook"
              label="Facebook (dirección de la página)"
              icon={<Globe size={15} />}
              value={facebook}
              onChange={setFacebook}
              placeholder={examples.facebook}
            />
          </form>
        </CardContent>
      </Card>

      <SaveBar
        dirty={isDirty(draft, baseline)}
        formId="redes-form"
        saving={isPending}
        onDiscard={() => { setInstagram(baseline.instagram); setFacebook(baseline.facebook) }}
      />
    </div>
  )
}

export default function RedesPage() {
  return <SiteConfigGate>{(siteId, config) => <RedesForm siteId={siteId} config={config} />}</SiteConfigGate>
}
