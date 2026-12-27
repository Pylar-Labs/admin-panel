'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { upsertSiteConfig } from '@/lib/supabase/queries'
import { saveErrorMessage } from '@/lib/utils'
import { RESTAURANT_EXAMPLES } from '@/lib/examples'
import { CONTRACTS } from '@/lib/contract/contract.generated'
import { isOverMaxItems } from '@/lib/contract/limits'
import { sectionsFor } from '@/lib/sections'
import { EMPTY_BLOCK, pageColumn, pageForm, type BlockForm } from '@/lib/restaurant'
import { SiteConfigGate } from '@/components/admin/SiteConfigGate'
import { SectionNotUsed } from '@/components/admin/SectionNotUsed'
import { SectionIssues } from '@/components/admin/SectionIssues'
import { SaveBar } from '@/components/admin/SaveBar'
import { isDirty } from '@/lib/save-bar'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { LimitedField } from '@/components/admin/LimitedField'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { SiteConfig } from '@/types/database'

const R = CONTRACTS.restaurante
const MAX_BLOCKS = R.maxItems['page.blocks']

// `key` identifica al bloque al reordenar o quitar: así una foto que se está subiendo no cae en otro.
type Block = BlockForm & { key: string }
const withKey = (block: BlockForm): Block => ({ ...block, key: crypto.randomUUID() })

// Página libre de Negocio+ (`extra_page`).
function PaginaForm({ siteId, config }: { siteId: string; config: SiteConfig | null }) {
  const [initial] = useState(() => pageForm(config?.extra_page))
  const [slug, setSlug] = useState(initial.slug)
  const [title, setTitle] = useState(initial.title)
  const [blocks, setBlocks] = useState<Block[]>(() => initial.blocks.map(withKey))
  const draft = { slug, title, blocks }
  const [baseline, setBaseline] = useState(draft) // lo último guardado
  const [uploads, setUploads] = useState(0)
  const [isPending, startTransition] = useTransition()

  const update = (key: string, values: Partial<BlockForm>) =>
    setBlocks((all) => all.map((b) => (b.key === key ? { ...b, ...values } : b)))

  function move(i: number, to: number) {
    setBlocks((all) => {
      const next = [...all]
      next.splice(to, 0, ...next.splice(i, 1))
      return next
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const { error } = await upsertSiteConfig(siteId, { extra_page: pageColumn({ slug, title, blocks }) })
      if (error) { toast.error(saveErrorMessage(error)); return }
      setBaseline(draft)
      toast.success('Página guardada')
    })
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Página propia</h1>
        <p className="mt-1 text-sm text-muted-foreground">Una página más en tu web, con lo que quieras contar. Su título aparece en el menú de arriba.</p>
      </div>

      <SectionIssues section="pagina" />

      <form id="pagina-form" onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Datos de la página</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="page-slug">Dirección de la página</Label>
              <LimitedField id="page-slug" value={slug} onChange={setSlug} limit={R.limits['page.slug']} placeholder={RESTAURANT_EXAMPLES.pageSlug} describedBy="page-slug-help" />
              <p id="page-slug-help" className="text-xs text-muted-foreground">Es el final de la dirección, como tuweb.com/eventos. Usá minúsculas, números y guiones, sin espacios ni acentos. No puede ser «menu», «404» ni «index».</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="page-title">Título</Label>
              <LimitedField id="page-title" value={title} onChange={setTitle} limit={R.limits['page.title']} placeholder={RESTAURANT_EXAMPLES.pageTitle} />
            </div>
          </CardContent>
        </Card>

        {blocks.map((block, i) => (
          <Card key={block.key} id={`block-${i}`} tabIndex={-1}>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">Bloque {i + 1}</CardTitle>
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Subir bloque ${i + 1}`}><ArrowUp size={15} /></Button>
                <Button type="button" variant="ghost" size="icon" disabled={i === blocks.length - 1} onClick={() => move(i, i + 1)} aria-label={`Bajar bloque ${i + 1}`}><ArrowDown size={15} /></Button>
                <Button type="button" variant="ghost" size="icon" disabled={blocks.length === 1} onClick={() => setBlocks((all) => all.filter((b) => b.key !== block.key))} aria-label={`Quitar bloque ${i + 1}`}><Trash2 size={15} /></Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={`${block.key}-title`}>Título del bloque</Label>
                <LimitedField id={`${block.key}-title`} value={block.title} onChange={(v) => update(block.key, { title: v })} limit={R.limits['page.blocks[].title']} placeholder={RESTAURANT_EXAMPLES.blockTitle} />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${block.key}-text`}>Texto</Label>
                <LimitedField id={`${block.key}-text`} multiline rows={4} value={block.text} onChange={(v) => update(block.key, { text: v })} limit={R.limits['page.blocks[].text']} placeholder={RESTAURANT_EXAMPLES.blockText} />
              </div>
              <ImageUpload bucket="images" path={`${siteId}/page`} currentUrl={block.image_url || null} onUpload={(url) => update(block.key, { image_url: url })} label={`Foto del bloque ${i + 1} (opcional)`} onBusy={setUploads} />
              <div className="space-y-2">
                <Label htmlFor={`${block.key}-alt`}>Texto alternativo de la foto (obligatorio si hay foto)</Label>
                <LimitedField id={`${block.key}-alt`} value={block.image_alt} onChange={(v) => update(block.key, { image_alt: v })} limit={R.limits['page.blocks[].image.alt']} invalid={!!block.image_url && !block.image_alt.trim()} describedBy={block.image_url && !block.image_alt.trim() ? `${block.key}-alt-error` : undefined} />
                {block.image_url && !block.image_alt.trim() && <p id={`${block.key}-alt-error`} role="status" className="text-xs text-destructive">A esta foto le falta la descripción: se guarda igual, pero hace falta para publicar.</p>}
              </div>
            </CardContent>
          </Card>
        ))}

        {isOverMaxItems(blocks.length, MAX_BLOCKS) && (
          <p className="text-sm text-destructive">Máximo {MAX_BLOCKS} bloques: se guardan igual, pero hay que dejar {MAX_BLOCKS} para publicar.</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" disabled={blocks.length >= MAX_BLOCKS} onClick={() => setBlocks((all) => [...all, withKey(EMPTY_BLOCK)])}>
            <Plus size={14} /><span className="ml-1">Agregar bloque</span>
          </Button>
          <p className="text-xs text-muted-foreground">De 1 a {MAX_BLOCKS} bloques.</p>
        </div>
      </form>

      <SaveBar
        dirty={isDirty(draft, baseline)}
        formId="pagina-form"
        saving={isPending}
        busy={uploads > 0}
        onDiscard={() => { setSlug(baseline.slug); setTitle(baseline.title); setBlocks(baseline.blocks) }}
      />
    </div>
  )
}

export default function PaginaPage() {
  return <SiteConfigGate>{(siteId, config) => (sectionsFor(config?.template, config?.plan).includes('pagina') ? <PaginaForm siteId={siteId} config={config} /> : <SectionNotUsed />)}</SiteConfigGate>
}
