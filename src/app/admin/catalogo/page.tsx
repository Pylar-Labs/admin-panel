'use client'

import { useState, useTransition, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { getProducts, upsertProduct, deleteProduct, upsertSiteConfig } from '@/lib/supabase/queries'
import { saveErrorMessage } from '@/lib/utils'
import { examplesFor, RESTAURANT_EXAMPLES } from '@/lib/examples'
import { CONTRACTS } from '@/lib/contract/contract.generated'
import { BUTTON_MODES, MAX_FEATURED, buttonMode, featuredCount, usedCategories } from '@/lib/restaurant'
import { sectionLabel } from '@/lib/publish/locate-errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { SiteConfigGate } from '@/components/admin/SiteConfigGate'
import { SaveButton } from '@/components/admin/SaveButton'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { LimitedField } from '@/components/admin/LimitedField'
import { NativeSelect } from '@/components/admin/NativeSelect'
import { contractFor } from '@/lib/contract/for-template'
import { isOverMaxItems, needsFullUrl } from '@/lib/contract/limits'
import { makeSlug } from '@/lib/slug'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SectionIssues } from '@/components/admin/SectionIssues'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { afterRead, type LoadState } from '@/lib/site-load'
import { planUsage } from '@/lib/plan-usage'
import { sectionsFor } from '@/lib/sections'
import { useCatalogShown } from '@/hooks/useCatalogShown'
import { SectionNotUsed } from '@/components/admin/SectionNotUsed'
import { AlertCircle, Plus, Pencil, Trash2 } from 'lucide-react'
import type { Product, SiteConfig } from '@/types/database'

const EMPTY_FORM = { name: '', description: '', price: '', category: '', order: 0, image_url: '', link: '', image_alt: '', featured: false }
// El contrato no admite decimales en estas monedas (lo dice en la descripción del precio).
const NO_DECIMALS = ['CLP', 'COP']

function CatalogoEditor({ siteId, config }: { siteId: string; config: SiteConfig | null }) {
  // Portfolio: el catálogo son «Proyectos», con enlace por proyecto y los avisos de límites de su contrato.
  const template = config?.template ?? 'landing'
  const portfolio = template === 'portfolio'
  const CONTRACT = contractFor(template)
  const L = CONTRACT.limits
  const examples = examplesFor(template)
  // Restaurante: el catálogo es el «Menú»; su contrato nombra los campos de otra forma.
  const restaurant = template === 'restaurante'
  const R = CONTRACTS.restaurante
  const limits = restaurant
    ? { name: R.limits['menu.categories[].dishes[].name'], description: R.limits['menu.categories[].dishes[].description'], category: R.limits['menu.categories[].name'], cta: R.limits['menu.ctaLabel'] }
    : { name: L['products[].name'], description: L['products[].description'], category: L['products[].category'], cta: L['productGridConfig.ctaLabel'] }
  const noun = portfolio ? 'proyecto' : restaurant ? 'plato' : 'producto'
  const Noun = portfolio ? 'Proyecto' : restaurant ? 'Plato' : 'Producto'
  const settingsTitle = portfolio ? 'Ajustes de proyectos' : restaurant ? 'Ajustes del menú' : 'Ajustes del catálogo'
  const [products, setProducts] = useState<LoadState<Product[]>>({ status: 'loading' })
  const items = products.status === 'ready' ? products.data : []
  const [filter, setFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saved, setSaved] = useState(false)
  const [uploads, setUploads] = useState(0)
  const [isPending, startTransition] = useTransition()
  const [catalog, setCatalog] = useState(() => ({
    currency: config?.currency ?? 'ARS',
    show_prices: config?.show_prices ?? true,
    group_by_category: config?.group_by_category ?? false,
    product_cta_label: config?.product_cta_label ?? '',
    menu_button_mode: buttonMode(config?.menu_button_mode),
  }))
  const [savedCatalog, setSavedCatalog] = useState(false)
  const [isPendingCatalog, startCatalogTransition] = useTransition()

  // El estado se guarda dentro de un .then, no dentro del efecto.
  const load = useCallback(() => getProducts(siteId).then(
    (data) => setProducts((previous) => afterRead(previous, data)),
    () => setProducts((previous) => afterRead(previous, null)),
  ), [siteId])

  useEffect(() => {
    load()
  }, [load])

  function retryLoad() {
    setProducts({ status: 'loading' })
    load()
  }

  const categories = ['all', ...Array.from(new Set(items.map((i) => i.category).filter(Boolean) as string[]))]
  const filtered = filter === 'all' ? items : items.filter((i) => i.category === filter)
  // Solo con la lista leída: un «0 de 20» mientras carga sería falso.
  const usage = products.status === 'ready' ? planUsage(config?.plan, template, items.filter((i) => i.active === true).length) : null

  function openNew() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEdit(item: Product) {
    setEditing(item)
    setForm({
      name: item.name ?? '',
      description: item.description ?? '',
      price: item.price != null ? String(item.price) : '',
      category: item.category ?? '',
      order: item.order ?? 0,
      image_url: item.image_url ?? '',
      link: item.link ?? '',
      image_alt: item.image_alt ?? '',
      featured: item.featured === true,
    })
    setDialogOpen(true)
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        name: form.name,
        description: form.description,
        price: form.price ? parseFloat(form.price) : null,
        category: form.category || null,
        order: form.order,
        image_url: form.image_url || null,
        ...(portfolio ? { link: form.link.trim() || null } : {}),
        // Restaurante: la categoría sin espacios sobrantes, para no duplicarla al agrupar.
        ...(restaurant ? { category: form.category.trim() || null, image_alt: form.image_alt.trim() ? form.image_alt : null, featured: form.featured } : {}),
        // El identificador se crea una sola vez y no cambia al renombrar (RF-5).
        ...(editing ? {} : { slug: makeSlug(form.name, items.flatMap((i) => (i.slug ? [i.slug] : []))) }),
      }
      const { error } = await upsertProduct(siteId, payload)
      if (error) { toast.error(saveErrorMessage(error)); return }
      toast.success(editing ? `${Noun} actualizado` : `${Noun} agregado`)
      setDialogOpen(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
      load()
    })
  }

  function handleSaveCatalog(e: React.FormEvent) {
    e.preventDefault()
    startCatalogTransition(async () => {
      // Restaurante agrupa siempre y tiene modo de botón; a cada template solo se le envían sus columnas.
      const { group_by_category, menu_button_mode, ...common } = catalog
      const { error } = await upsertSiteConfig(siteId, {
        ...common,
        ...(restaurant ? { menu_button_mode } : { group_by_category }),
        product_cta_label: catalog.product_cta_label.trim() ? catalog.product_cta_label : null,
      })
      if (error) { toast.error(saveErrorMessage(error)); return }
      setSavedCatalog(true)
      toast.success(`${settingsTitle} guardados`)
      setTimeout(() => setSavedCatalog(false), 2500)
    })
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const { error } = await deleteProduct(id)
      if (error) { toast.error('Error al eliminar.'); return }
      toast.success(`${Noun} eliminado`)
      setConfirmId(null)
      load()
    })
  }

  async function handleToggle(item: Product) {
    const { error } = await upsertProduct(siteId, { id: item.id, active: !item.active })
    if (error) { toast.error(saveErrorMessage(error)); return }
    load()
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">{sectionLabel('catalogo', template)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{portfolio ? 'Tus proyectos con foto y enlace.' : restaurant ? 'Tus platos, por categoría.' : template === 'profesional' ?'Tus productos con foto y precio.' : 'Tus productos o servicios con foto y precio.'}</p>
        </div>
        <Button onClick={openNew} size="sm" className="gap-1.5">
          <Plus size={15} /> Agregar
        </Button>
      </div>

      {usage && (
        <p role="status" className={`flex items-start gap-2 text-sm ${usage.over ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
          {usage.over && <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />}
          {usage.text}
        </p>
      )}

      {/* La clave cambia con cada cambio guardado (también activar, desactivar y borrar): el aviso no queda viejo. */}
      <SectionIssues section="catalogo" refreshKey={`${saved}|${savedCatalog}|${JSON.stringify(items)}`} />

      <form onSubmit={handleSaveCatalog}>
        <Card>
          <CardHeader><CardTitle className="text-base">{settingsTitle}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="cat-currency">Moneda</Label>
                <NativeSelect id="cat-currency" aria-describedby={NO_DECIMALS.includes(catalog.currency) ? 'cat-currency-help' : undefined} value={catalog.currency} onChange={(e) => setCatalog((c) => ({ ...c, currency: e.target.value }))}>
                  {CONTRACT.currencies.map((code) => <option key={code} value={code}>{code}</option>)}
                </NativeSelect>
                {NO_DECIMALS.includes(catalog.currency) && <p id="cat-currency-help" className="text-xs text-muted-foreground">En {catalog.currency} los precios van sin decimales.</p>}
              </div>
              {restaurant && (
                <div className="space-y-2">
                  <Label htmlFor="cat-mode">Modo del botón de cada plato</Label>
                  <NativeSelect id="cat-mode" value={catalog.menu_button_mode} onChange={(e) => setCatalog((c) => ({ ...c, menu_button_mode: buttonMode(e.target.value) }))}>
                    {BUTTON_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </NativeSelect>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="cat-cta">{restaurant ? 'Texto del botón (opcional)' : 'Texto del botón de consulta (opcional)'}</Label>
                <LimitedField id="cat-cta" value={catalog.product_cta_label} onChange={(v) => setCatalog((c) => ({ ...c, product_cta_label: v }))} limit={limits.cta} placeholder={restaurant ? BUTTON_MODES.find((m) => m.value === catalog.menu_button_mode)?.label : 'Consultar por WhatsApp'} />
              </div>
            </div>
            <div className="flex min-h-11 items-center justify-between gap-4">
              <Label htmlFor="cat-show-prices">Mostrar precios en la web</Label>
              <Switch id="cat-show-prices" checked={catalog.show_prices} onCheckedChange={(v) => setCatalog((c) => ({ ...c, show_prices: v }))} />
            </div>
            {!restaurant && (
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="cat-group">Agrupar los {noun}s por categoría</Label>
                <Switch id="cat-group" checked={catalog.group_by_category} onCheckedChange={(v) => setCatalog((c) => ({ ...c, group_by_category: v }))} />
              </div>
            )}
            <SaveButton isPending={isPendingCatalog} saved={savedCatalog} />
          </CardContent>
        </Card>
      </form>

      {!restaurant && isOverMaxItems(items.length, CONTRACT.maxItems.products) && (
        <p className="text-sm text-destructive">Máximo {CONTRACT.maxItems.products} {noun}s: se guardan igual, pero hay que dejar {CONTRACT.maxItems.products} para publicar.</p>
      )}
      {restaurant && (
        <>
          <p className="text-sm text-muted-foreground">Los platos salen por su número de orden y las categorías aparecen en el orden de su primer plato.</p>
          {isOverMaxItems(usedCategories(items.filter((i) => i.active)).length, R.maxItems['menu.categories']) && (
            <p className="text-sm text-destructive">Máximo {R.maxItems['menu.categories']} categorías: se guardan igual, pero hay que dejar {R.maxItems['menu.categories']} para publicar.</p>
          )}
          {featuredCount(items) > MAX_FEATURED && (
            <p className="text-sm text-destructive">Hay {featuredCount(items)} platos destacados: hay que dejar {MAX_FEATURED} para publicar.</p>
          )}
        </>
      )}

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`min-h-11 min-w-11 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === cat ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground hover:bg-border hover:text-foreground'
              }`}
            >
              {cat === 'all' ? 'Todos' : cat}
            </button>
          ))}
        </div>
      )}

      {products.status === 'loading' ? (
        <p role="status" className="text-sm text-muted-foreground">Cargando…</p>
      ) : products.status === 'error' ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>No pudimos cargar tus {noun}s</AlertTitle>
          <AlertDescription>
            <p>Revisá tu conexión y probá de nuevo.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={retryLoad}>Reintentar</Button>
          </AlertDescription>
        </Alert>
      ) : filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          {items.length === 0 ? (portfolio ? 'Todavía no hay proyectos. ¡Agregá el primer proyecto!' : restaurant ? 'El menú está vacío. ¡Agregá el primer plato!' : 'El catálogo está vacío. ¡Agregá el primer producto!') : `No hay ${noun}s en esta categoría.`}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-2 rounded-xl border p-3 transition-opacity ${
                item.active ? 'border-border bg-card' : 'border-border bg-muted'
              }`}
            >
              <div className="flex gap-3">
              {item.image_url ? (
                <img src={item.image_url} alt={item.name ?? ''} className={`h-16 w-16 shrink-0 rounded-lg object-cover${item.active ? '' : ' opacity-60'}`} />
              ) : (
                <div className="h-16 w-16 shrink-0 rounded-lg bg-muted" />
              )}
              <div className="flex-1 min-w-0">
                <div className={`flex items-start justify-between gap-1${restaurant ? ' flex-wrap' : ''}`}>
                  <p className={`${restaurant ? 'min-w-0 break-words' : 'truncate'} text-sm font-medium text-foreground`}>{item.name}</p>
                  {restaurant && item.featured && <Badge variant="outline" className="shrink-0 text-xs">Destacado</Badge>}
                  {item.category && <Badge variant="secondary" className="shrink-0 text-xs">{item.category}</Badge>}
                </div>
                {item.description && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{item.description}</p>}
                {item.price != null && <p className="mt-1 text-xs font-medium text-foreground">{item.price.toLocaleString('es-AR', { style: 'currency', currency: catalog.currency })}</p>}
              </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <Switch checked={item.active ?? false} onCheckedChange={() => handleToggle(item)} aria-label={`${item.name || noun}: en la web`} />
                  En la web
                </label>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={() => openEdit(item)} aria-label={`Editar ${item.name || noun}`}><Pencil /></Button>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => setConfirmId(item.id)} aria-label={`Eliminar ${item.name || noun}`}><Trash2 /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `Editar ${noun}` : `Nuevo ${noun}`}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex min-h-0 flex-col">
            <DialogBody>
            <div className="space-y-2">
              <Label>Foto del {noun}</Label>
              <ImageUpload
                bucket="images"
                path={`${siteId}/catalogo/${editing?.id ?? 'nuevo'}`}
                currentUrl={form.image_url || null}
                onUpload={(url) => setForm((f) => ({ ...f, image_url: url }))}
                label="Subir foto"
                onBusy={setUploads}
              />
            </div>
            {restaurant && (
              <div className="space-y-2">
                <Label htmlFor="prod-alt">Texto alternativo de la foto (obligatorio si hay foto)</Label>
                <LimitedField id="prod-alt" value={form.image_alt} onChange={(v) => setForm((f) => ({ ...f, image_alt: v }))} limit={R.limits['menu.categories[].dishes[].image.alt']} placeholder={RESTAURANT_EXAMPLES.dishAlt} invalid={!!form.image_url && !form.image_alt.trim()} describedBy={form.image_url && !form.image_alt.trim() ? 'prod-alt-error' : undefined} />
                {form.image_url && !form.image_alt.trim() && <p id="prod-alt-error" role="status" className="text-xs text-destructive">A esta foto le falta la descripción: se guarda igual, pero hace falta para publicar.</p>}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="prod-name">Nombre</Label>
              <LimitedField id="prod-name" value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} limit={limits.name} placeholder={examples.product} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-desc">Descripción</Label>
              <LimitedField id="prod-desc" multiline={!restaurant} rows={2} value={form.description} onChange={(v) => setForm((f) => ({ ...f, description: v }))} limit={limits.description} placeholder={restaurant ? RESTAURANT_EXAMPLES.dishDescription : 'Descripción breve...'} />
            </div>
            <div className={restaurant ? 'grid grid-cols-1 gap-4 sm:grid-cols-2' : 'grid grid-cols-2 gap-4'}>
              <div className="space-y-2">
                <Label htmlFor="prod-price">Precio{catalog.show_prices && !restaurant ? ' (obligatorio para publicar)' : ' (opcional)'}</Label>
                <Input id="prod-price" type="number" min={0} step={NO_DECIMALS.includes(catalog.currency) ? '1' : '0.01'} value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prod-cat">Categoría{restaurant && ' (obligatoria para publicar)'}</Label>
                <LimitedField id="prod-cat" list={restaurant ? 'used-categories' : undefined} value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v }))} limit={limits.category} placeholder={examples.category} invalid={(restaurant && !form.category.trim()) || (!restaurant && catalog.group_by_category && !form.category)} describedBy={(restaurant && !form.category.trim()) || (!restaurant && catalog.group_by_category && !form.category) ? 'prod-cat-error' : undefined} />
                {restaurant && <datalist id="used-categories">{usedCategories(items).map((c) => <option key={c} value={c} />)}</datalist>}
                {restaurant && !form.category.trim() && <p id="prod-cat-error" className="text-xs text-destructive">Falta la categoría: se guarda igual, pero hace falta para publicar.</p>}
                {!restaurant && catalog.group_by_category && !form.category && <p id="prod-cat-error" className="text-xs text-destructive">Obligatoria para publicar: {portfolio ? 'los proyectos se agrupan' : 'el catálogo agrupa'} por categoría.</p>}
              </div>
            </div>
            {restaurant && (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="prod-featured">Destacado</Label>
                  <Switch id="prod-featured" checked={form.featured} onCheckedChange={(v) => setForm((f) => ({ ...f, featured: v }))} />
                </div>
                <p className="text-xs text-muted-foreground">Con el plan Negocio+, los destacados aparecen en la página de inicio. Hasta {MAX_FEATURED}.</p>
                {form.featured && featuredCount(items, editing?.id, true) > MAX_FEATURED && (
                  <p role="status" className="text-xs text-destructive">Ya hay {MAX_FEATURED} destacados: se guarda igual, pero hay que dejar {MAX_FEATURED} para publicar.</p>
                )}
              </div>
            )}
            {portfolio && (
              <div className="space-y-2">
                <Label htmlFor="prod-link">Enlace del proyecto (opcional)</Label>
                <LimitedField id="prod-link" value={form.link} onChange={(v) => setForm((f) => ({ ...f, link: v }))} limit={L['products[].link' as keyof typeof L]} placeholder="https://..." invalid={needsFullUrl(form.link)} describedBy={needsFullUrl(form.link) ? 'prod-link-error' : undefined} />
                {needsFullUrl(form.link) && <p id="prod-link-error" className="text-xs text-destructive">Pegá la dirección completa, empezando con https://. Se guarda igual, pero hace falta para publicar.</p>}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="prod-order">Orden</Label>
              <Input id="prod-order" type="number" min={0} value={form.order} onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))} className="w-24" />
            </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <SaveButton isPending={isPending} disabled={uploads > 0} saved={saved} label={editing ? 'Guardar cambios' : 'Agregar'} />
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>¿Eliminar {noun}?</DialogTitle></DialogHeader>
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

// Esencial entra solo si le quedan productos activos. Se decide al abrir: desactivar el último no cierra la pantalla.
function CatalogoAccess({ siteId, config }: { siteId: string; config: SiteConfig | null }) {
  const shown = useCatalogShown(siteId, config?.plan)
  if (shown === null) return <p role="status" className="text-sm text-muted-foreground">Cargando…</p>
  return sectionsFor(config?.template, config?.plan, shown).includes('catalogo') ? <CatalogoEditor siteId={siteId} config={config} /> : <SectionNotUsed />
}

export default function CatalogoPage() {
  return <SiteConfigGate>{(siteId, config) => <CatalogoAccess siteId={siteId} config={config} />}</SiteConfigGate>
}
