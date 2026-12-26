'use client'

import { useState, useTransition, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { SiteConfigGate } from '@/components/admin/SiteConfigGate'
import { sectionsFor } from '@/lib/sections'
import { SectionNotUsed } from '@/components/admin/SectionNotUsed'
import { LoadStatus } from '@/components/admin/LoadStatus'
import { useFocusAfterDelete } from '@/hooks/useFocusAfterDelete'
import { dialogFocus } from '@/hooks/useGoToField'
import { afterRead, type LoadState } from '@/lib/site-load'
import { getTestimonials, upsertTestimonial, deleteTestimonial } from '@/lib/supabase/queries'
import { saveErrorMessage } from '@/lib/utils'
import { examplesFor } from '@/lib/examples'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { SaveButton } from '@/components/admin/SaveButton'
import { SaveBar } from '@/components/admin/SaveBar'
import { LimitedField } from '@/components/admin/LimitedField'
import { SectionIssues } from '@/components/admin/SectionIssues'
import { CONTRACT } from '@/lib/contract/contract.generated'
import { isOverMaxItems } from '@/lib/contract/limits'
import { Plus, Pencil, Trash2, Star } from 'lucide-react'
import type { Testimonial } from '@/types/database'

const EMPTY_FORM = { author_name: '', role: '', text: '', rating: 5, order: 0 }
const L = CONTRACT.limits

function TestimoniosEditor({ siteId, template }: { siteId: string; template: string | undefined }) {
  const examples = examplesFor(template)
  const [list, setList] = useState<LoadState<Testimonial[]>>({ status: 'loading' })
  const items = list.status === 'ready' ? list.data : []
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const { addRef, markDeleted, finalFocus } = useFocusAfterDelete()
  const [editing, setEditing] = useState<Testimonial | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saved, setSaved] = useState(false)
  const [isPending, startTransition] = useTransition()

  // El estado se guarda dentro de un .then, no dentro del efecto.
  const load = useCallback(() => getTestimonials(siteId).then(
    (data) => setList((previous) => afterRead(previous, data)),
    () => setList((previous) => afterRead(previous, null)),
  ), [siteId])

  useEffect(() => {
    load()
  }, [load])

  function retryLoad() {
    setList({ status: 'loading' })
    load()
  }

  function openNew() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEdit(item: Testimonial) {
    setEditing(item)
    setForm({ author_name: item.author_name ?? '', role: item.role ?? '', text: item.text ?? '', rating: item.rating ?? 5, order: item.order ?? 0 })
    setDialogOpen(true)
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!siteId) return
    startTransition(async () => {
      const values = { ...form, role: form.role.trim() ? form.role : null }
      const payload = editing ? { id: editing.id, ...values } : values
      const { error } = await upsertTestimonial(siteId, payload)
      if (error) { toast.error(saveErrorMessage(error)); return }
      toast.success(editing ? 'Testimonio actualizado' : 'Testimonio agregado')
      setDialogOpen(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
      load()
    })
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const { error } = await deleteTestimonial(id)
      if (error) { toast.error('Error al eliminar.'); return }
      toast.success('Testimonio eliminado')
      markDeleted()
      setConfirmId(null)
      load()
    })
  }

  async function handleToggle(item: Testimonial) {
    if (!siteId) return
    const { error } = await upsertTestimonial(siteId, { id: item.id, active: !item.active })
    if (error) { toast.error(saveErrorMessage(error)); return }
    load()
  }

  if (list.status !== 'ready') return <LoadStatus error={list.status === 'error' ? { what: 'tus testimonios', onRetry: retryLoad } : undefined} />

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Testimonios</h1>
          <p className="mt-1 text-sm text-muted-foreground">Lo que dicen tus clientes.</p>
        </div>
        <Button ref={addRef} id="add-testimonios" onClick={openNew} size="sm" className="gap-1.5">
          <Plus size={15} /> Agregar
        </Button>
      </div>

      <SectionIssues section="testimonios" />

      {isOverMaxItems(items.length, CONTRACT.maxItems.testimonials) && (
        <p className="text-sm text-destructive">Máximo {CONTRACT.maxItems.testimonials} testimonios: se guardan igual, pero hay que dejar {CONTRACT.maxItems.testimonials} para publicar.</p>
      )}

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          Todavía no hay testimonios. ¡Agregá el primero!
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm text-foreground truncate">{item.author_name}</p>
                    <div className="flex">
                      {Array.from({ length: item.rating ?? 5 }).map((_, i) => (
                        <Star key={i} size={12} className="fill-warning text-warning" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{item.text}</p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <Switch checked={item.active ?? false} onCheckedChange={() => handleToggle(item)} aria-label={`${item.author_name || 'testimonio'}: en la web`} />
                    En la web
                  </label>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="text-muted-foreground" id={`item-${item.id}`} onClick={() => openEdit(item)} aria-label={`Editar ${item.author_name || 'testimonio'}`}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => setConfirmId(item.id)} aria-label={`Eliminar ${item.author_name || 'testimonio'}`}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <SaveBar />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md" initialFocus={dialogFocus}>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar testimonio' : 'Nuevo testimonio'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex min-h-0 flex-col">
            <DialogBody>
            <div className="space-y-2">
              <Label htmlFor="author_name">Nombre del cliente</Label>
              <LimitedField id="author_name" value={form.author_name} onChange={(v) => setForm((f) => ({ ...f, author_name: v }))} limit={L['testimonials[].name']} placeholder="María García" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Rol o relación con el negocio (opcional)</Label>
              <LimitedField id="role" value={form.role} onChange={(v) => setForm((f) => ({ ...f, role: v }))} limit={L['testimonials[].role']} placeholder={examples.testimonialRole} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="text">Comentario</Label>
              <LimitedField id="text" multiline value={form.text} onChange={(v) => setForm((f) => ({ ...f, text: v }))} limit={L['testimonials[].text']} placeholder={examples.testimonialText} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rating">Estrellas (1-5)</Label>
                <Input id="rating" type="number" min={1} max={5} value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: Number(e.target.value) }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order">Orden</Label>
                <Input id="order" type="number" min={0} value={form.order} onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))} />
              </div>
            </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <SaveButton isPending={isPending} saved={saved} label={editing ? 'Guardar cambios' : 'Agregar'} />
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent className="sm:max-w-sm" finalFocus={finalFocus}>
          <DialogHeader>
            <DialogTitle>¿Eliminar testimonio?</DialogTitle>
          </DialogHeader>
          <DialogBody><p className="text-sm text-muted-foreground">Esta acción no se puede deshacer.</p></DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmId(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={isPending} onClick={() => confirmId && handleDelete(confirmId)}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function TestimoniosPage() {
  return (
    <SiteConfigGate>
      {(siteId, config) => (sectionsFor(config?.template ?? 'landing').includes('testimonios') ? <TestimoniosEditor siteId={siteId} template={config?.template} /> : <SectionNotUsed />)}
    </SiteConfigGate>
  )
}
