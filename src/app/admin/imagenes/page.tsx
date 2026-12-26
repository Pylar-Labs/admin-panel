'use client'

import { useState, useTransition, useEffect, useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { upsertSiteConfig, getGallery, addGalleryImage, updateGalleryImage, deleteGalleryImage } from '@/lib/supabase/queries'
import { RESTAURANT_EXAMPLES } from '@/lib/examples'
import { isOverMaxItems, type TextLimit } from '@/lib/contract/limits'
import { createClient } from '@/lib/supabase/client'
import { saveErrorMessage } from '@/lib/utils'
import { publishedImages, removedMainImages, saveThenRemove, uniquePath } from '@/lib/storage'
import { SiteConfigGate } from '@/components/admin/SiteConfigGate'
import { SaveButton } from '@/components/admin/SaveButton'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { NotPublishedNotice } from '@/components/admin/NotPublishedNotice'
import { LoadStatus } from '@/components/admin/LoadStatus'
import { useFocusAfterDelete } from '@/hooks/useFocusAfterDelete'
import { afterRead, type LoadState } from '@/lib/site-load'
import { SectionIssues } from '@/components/admin/SectionIssues'
import { LimitedField } from '@/components/admin/LimitedField'
import { Label } from '@/components/ui/label'
import { CONTRACTS } from '@/lib/contract/contract.generated'
import { mainImageOnly } from '@/lib/sections'
import { Upload, X } from 'lucide-react'
import type { GalleryImage, SiteConfig } from '@/types/database'

const R = CONTRACTS.restaurante

// Texto alternativo de una foto de restaurante: avisa si falta, sin impedir guardar.
function AltField({ id, value, onChange, limit, placeholder, missing }: {
  id: string; value: string; onChange: (value: string) => void; limit: TextLimit; placeholder: string; missing: boolean
}) {
  return (
    <div className="space-y-2 pt-2">
      <Label htmlFor={id}>Texto alternativo de la foto (obligatorio si hay foto)</Label>
      <LimitedField id={id} value={value} onChange={onChange} limit={limit} placeholder={placeholder} invalid={missing} describedBy={missing ? `${id}-help ${id}-error` : `${id}-help`} />
      <p id={`${id}-help`} className="text-xs text-muted-foreground">Describe la foto para quien no puede verla.</p>
      {missing && <p id={`${id}-error`} role="status" className="text-xs text-destructive">A esta foto le falta la descripción: se guarda igual, pero hace falta para publicar.</p>}
    </div>
  )
}

// Foto de la galería de restaurante: la descripción (`caption`) es su texto alternativo.
function GalleryPhoto({ image, number, onSaved, onDelete }: { image: GalleryImage; number: number; onSaved: () => void; onDelete: () => void }) {
  const [caption, setCaption] = useState(image.caption ?? '')
  const [isPending, startTransition] = useTransition()

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const { error } = await updateGalleryImage(image.id, { caption: caption.trim() ? caption : null })
      if (error) { toast.error(saveErrorMessage(error)); return }
      toast.success('Descripción guardada')
      onSaved()
    })
  }

  return (
    <li className="space-y-3 rounded-lg border border-border bg-card p-3">
      <img src={image.image_url ?? undefined} alt={caption} className="aspect-square w-full rounded-md object-cover" />
      <form onSubmit={handleSave} className="space-y-2">
        <AltField id={`gallery-${image.id}`} value={caption} onChange={setCaption} limit={R.limits['gallery[].alt']} placeholder={RESTAURANT_EXAMPLES.galleryAlt} missing={!caption.trim()} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="submit" size="sm" variant="outline" disabled={isPending} aria-label={`Guardar descripción de la foto ${number}`}>
            {isPending ? 'Guardando...' : 'Guardar descripción'}
          </Button>
          <Button type="button" size="sm" variant="destructive" onClick={onDelete} aria-label={`Quitar foto ${number}`}>Quitar</Button>
        </div>
      </form>
    </li>
  )
}

function ImagenesEditor({ siteId, config }: { siteId: string; config: SiteConfig | null }) {
  // Portfolio y profesional: solo la imagen principal (su contrato no tiene logo ni galería) y esa sí se publica.
  const onlyMain = mainImageOnly(config?.template)
  const professional = config?.template === 'profesional'
  // Restaurante: sin logo; principal, Nosotros y galería, todas publicadas.
  const restaurant = config?.template === 'restaurante'
  const published = publishedImages(config?.template)
  const maxPhotos = R.maxItems.gallery
  const [aboutUrl, setAboutUrl] = useState<string | null>(config?.about_image_url ?? null)
  const [aboutAlt, setAboutAlt] = useState(config?.about_image_alt ?? '')
  const [heroAlt, setHeroAlt] = useState(config?.hero_image_alt ?? '')
  const [logoUrl, setLogoUrl] = useState<string | null>(config?.logo_url ?? null)
  const [heroUrl, setHeroUrl] = useState<string | null>(config?.hero_image_url ?? null)
  // Lo que hay GUARDADO del logo y la imagen principal: sirve para saber, al guardar, si se quitó una y hay que borrar su archivo.
  const [savedLogo, setSavedLogo] = useState<string | null>(config?.logo_url ?? null)
  const [savedHero, setSavedHero] = useState<string | null>(config?.hero_image_url ?? null)
  const [photos, setPhotos] = useState<LoadState<GalleryImage[]>>({ status: 'loading' })
  const gallery = photos.status === 'ready' ? photos.data : []
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const { addRef, markDeleted, finalFocus } = useFocusAfterDelete()
  const [uploading, setUploading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [uploads, setUploads] = useState(0)
  const [isPending, startTransition] = useTransition()
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const activePhotos = gallery.filter((g) => g.active !== false).length

  // El estado se guarda dentro de un .then, no dentro del efecto.
  const load = useCallback(() => getGallery(siteId).then(
    (data) => setPhotos((previous) => afterRead(previous, data)),
    () => setPhotos((previous) => afterRead(previous, null)),
  ), [siteId])

  useEffect(() => {
    load()
  }, [load])

  function retryLoad() {
    setPhotos({ status: 'loading' })
    load()
  }

  // Borra el archivo del bucket al quitar una imagen. Mejor esfuerzo y SIEMPRE después de quitar la referencia de la base:
  // si falla, queda un archivo suelto (como antes), nunca una referencia a un archivo que no existe. Solo borra dentro de la
  // carpeta del sitio. (Las fotos del catálogo y las que van en lo publicado, según `publishedImages`, no se borran.)
  const removeFile = (path: string) => createClient().storage.from('images').remove([path])

  function handleSaveMain(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      // El archivo se borra recién con la referencia ya quitada de la base (el «×» solo vacía la pantalla).
      const error = await saveThenRemove(
        () => upsertSiteConfig(siteId, {
          hero_image_url: heroUrl,
          ...(onlyMain || restaurant ? {} : { logo_url: logoUrl }),
          ...(professional || restaurant ? { hero_image_alt: heroAlt.trim() ? heroAlt : null } : {}),
          ...(restaurant ? { about_image_url: aboutUrl, about_image_alt: aboutAlt.trim() ? aboutAlt : null } : {}),
        }),
        removedMainImages(published,{ logo: savedLogo, hero: savedHero }, { logo: logoUrl, hero: heroUrl }),
        siteId, removeFile
      )
      if (error) { toast.error(saveErrorMessage(error)); return }
      setSavedLogo(logoUrl)
      setSavedHero(heroUrl)
      setSaved(true)
      toast.success('Imágenes guardadas')
      setTimeout(() => setSaved(false), 2500)
    })
  }

  async function handleGalleryUpload(files: FileList) {
    if (files.length === 0) return
    setUploading(true)
    const supabase = createClient()
    const results = await Promise.all(
      Array.from(files).map(async (file) => {
        const path = uniquePath(`${siteId}/gallery/foto`, file.name)
        const { error: upErr } = await supabase.storage.from('images').upload(path, file, { upsert: false })
        if (upErr) return null
        const { data } = supabase.storage.from('images').getPublicUrl(path)
        return data.publicUrl
      })
    )
    const urls = results.filter(Boolean) as string[]
    if (urls.length > 0) {
      const added = await Promise.all(urls.map((url) => addGalleryImage(siteId, url)))
      const failed = added.find((r) => r.error)
      if (failed) {
        toast.error(saveErrorMessage(failed.error))
      } else {
        toast.success(urls.length > 1 ? `${urls.length} imágenes agregadas` : '1 imagen agregada')
      }
      load()
    }
    if (urls.length < files.length) toast.error('Algunas imágenes no se pudieron subir.')
    setUploading(false)
  }

  function handleDelete(id: string) {
    const url = gallery.find((g) => g.id === id)?.image_url
    startTransition(async () => {
      const error = await saveThenRemove(() => deleteGalleryImage(id), published ? [] : [url], siteId, removeFile)
      if (error) { toast.error('Error al eliminar.'); return }
      toast.success('Imagen eliminada')
      markDeleted()
      setConfirmId(null)
      load()
    })
  }

  // Sin galería no se lee nada más que la configuración, que ya llegó.
  if (!onlyMain && photos.status !== 'ready') return <LoadStatus error={photos.status === 'error' ? { what: 'tu galería', onRetry: retryLoad } : undefined} />

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Imágenes</h1>
        <p className="mt-1 text-sm text-muted-foreground">{professional ? 'Tu foto profesional.' : onlyMain ? 'Imagen principal de tu web.' : restaurant ? 'Imagen principal, foto de Nosotros y galería.' : 'Logo, imagen principal y galería de fotos.'}</p>
      </div>

      {/* En restaurante las fotos y descripciones de la galería también cambian los avisos. */}
      <SectionIssues section="imagenes" refreshKey={restaurant ? `${saved}|${gallery.map((g) => `${g.id}:${g.caption ?? ''}`).join()}` : saved} />

      <form onSubmit={handleSaveMain} className="space-y-6">
        {!onlyMain && !restaurant && (
        <Card>
          <CardHeader><CardTitle className="text-base">Logo</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <NotPublishedNotice />
            <ImageUpload bucket="images" path={`${siteId}/logo`} currentUrl={logoUrl} onUpload={(url) => setLogoUrl(url || null)} label="Subir logo" onBusy={setUploads} />
          </CardContent>
        </Card>
        )}

        <Card>
          <CardHeader><CardTitle className="text-base">{professional ? 'Foto profesional' : restaurant ? 'Imagen principal' : 'Imagen principal (hero)'}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {!onlyMain && !restaurant && <NotPublishedNotice />}
            <ImageUpload bucket="images" path={`${siteId}/hero`} currentUrl={heroUrl} onUpload={(url) => setHeroUrl(url || null)} label={professional ? 'Subir foto' : 'Subir imagen principal'} onBusy={setUploads} />
            {professional && (
              <div className="space-y-2 pt-2">
                <Label htmlFor="hero_alt">Texto alternativo de la foto (obligatorio si hay foto)</Label>
                <LimitedField id="hero_alt" value={heroAlt} onChange={setHeroAlt} limit={CONTRACTS.profesional.limits['hero.photo.alt']} placeholder="Ej: Retrato de Ana Pérez en su consultorio" describedBy="hero_alt-help" />
                <p id="hero_alt-help" className="text-xs text-muted-foreground">Describe la foto para quien no puede verla.</p>
              </div>
            )}
            {restaurant && (
              <AltField id="hero_alt" value={heroAlt} onChange={setHeroAlt} limit={R.limits['hero.image.alt']} placeholder={RESTAURANT_EXAMPLES.heroAlt} missing={!!heroUrl && !heroAlt.trim()} />
            )}
          </CardContent>
        </Card>

        {restaurant && (
          <Card>
            <CardHeader><CardTitle className="text-base">Foto de Nosotros</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <ImageUpload bucket="images" path={`${siteId}/about`} currentUrl={aboutUrl} onUpload={(url) => setAboutUrl(url || null)} label="Subir foto de Nosotros" onBusy={setUploads} />
              <AltField id="about_alt" value={aboutAlt} onChange={setAboutAlt} limit={R.limits['about.image.alt']} placeholder={RESTAURANT_EXAMPLES.aboutAlt} missing={!!aboutUrl && !aboutAlt.trim()} />
            </CardContent>
          </Card>
        )}

        <SaveButton isPending={isPending} disabled={uploads > 0} saved={saved} />
      </form>

      {!onlyMain && (
      <>
      <Separator />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-medium text-foreground">Galería de fotos</h2>
            <p className="text-sm text-muted-foreground">Podés subir varias imágenes a la vez.{restaurant && ` Hasta ${maxPhotos}, cada una con su descripción.`}</p>
            {!restaurant && <NotPublishedNotice />}
          </div>
          <Button ref={addRef} size="sm" variant="outline" className="gap-1.5" disabled={uploading} onClick={() => galleryInputRef.current?.click()}>
            <Upload size={14} />
            {uploading ? 'Subiendo...' : 'Subir fotos'}
          </Button>
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            aria-label="Subir fotos"
            className="hidden"
            onChange={(e) => e.target.files && handleGalleryUpload(e.target.files)}
          />
        </div>

        {restaurant && isOverMaxItems(activePhotos, maxPhotos) && (
          <p className="text-sm text-destructive">Máximo {maxPhotos} fotos: se guardan igual, pero hay que dejar {maxPhotos} para publicar.</p>
        )}

        {gallery.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            La galería está vacía. Subí las primeras fotos.
          </p>
        ) : restaurant ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {gallery.map((img, i) => (
              <GalleryPhoto key={img.id} image={img} number={i + 1} onSaved={load} onDelete={() => setConfirmId(img.id)} />
            ))}
          </ul>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {gallery.map((img, i) => (
              <div key={img.id} className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
                <img src={img.image_url ?? undefined} alt={img.caption ?? ''} className="h-full w-full object-cover" />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setConfirmId(img.id)}
                  className="absolute right-1.5 top-1.5"
                  aria-label={`Eliminar foto ${i + 1}${img.caption ? `: ${img.caption}` : ''}`}
                >
                  <X />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
      </>
      )}

      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent className="sm:max-w-sm" finalFocus={finalFocus}>
          <DialogHeader><DialogTitle>¿Eliminar imagen?</DialogTitle></DialogHeader>
          <DialogBody><p className="text-sm text-muted-foreground">Esta acción no se puede deshacer.</p></DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmId(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={isPending} onClick={() => confirmId && handleDelete(confirmId)}>Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function ImagenesPage() {
  return <SiteConfigGate>{(siteId, config) => <ImagenesEditor siteId={siteId} config={config} />}</SiteConfigGate>
}
