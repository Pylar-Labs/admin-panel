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
import { getServices, upsertService, deleteService } from '@/lib/supabase/queries'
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
import { NativeSelect } from '@/components/admin/NativeSelect'
import { SectionIssues } from '@/components/admin/SectionIssues'
import { contractFor } from '@/lib/contract/for-template'
import { isOverMaxItems } from '@/lib/contract/limits'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import type { Service, SiteTemplate } from '@/types/database'

const EMPTY_FORM = { title: '', description: '', order: 0, icon: '' }

function ServiciosEditor({ siteId, template }: { siteId: string; template: SiteTemplate }) {
  const CONTRACT = contractFor(template)
  const L = CONTRACT.limits
  const [list, setList] = useState<LoadState<Service[]>>({ status: 'loading' })
  const items = list.status === 'ready' ? list.data : []
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const { addRef, markDeleted, finalFocus } = useFocusAfterDelete()
  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saved, setSaved] = useState(false)
  const [isPending, startTransition] = useTransition()

  // El estado se guarda dentro de un .then, no dentro del efecto.
  const load = useCallback(() => getServices(siteId).then(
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

  function openEdit(item: Service) {
    setEditing(item)
    setForm({
      title: item.title ?? '',
      description: item.description ?? '',
      order: item.order ?? 0,
      icon: item.icon ?? '',
    })
    setDialogOpen(true)
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!siteId) return
    startTransition(async () => {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        title: form.title,
        description: form.description,
        order: form.order,
        icon: form.icon || null, // un valor fuera de la lista se conserva tal cual hasta que el cliente elija otro
      }
      const { error } = await upsertService(siteId, payload)
      if (error) { toast.error(saveErrorMessage(error)); return }
      toast.success(editing ? 'Servicio actualizado' : 'Servicio agregado')
      setDialogOpen(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
      load()
    })
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const { error } = await deleteService(id)
      if (error) { toast.error('Error al eliminar.'); return }
      toast.success('Servicio eliminado')
      markDeleted()
      setConfirmId(null)
      load()
    })
  }

  async function handleToggle(item: Service) {
    if (!siteId) return
    const { error } = await upsertService(siteId, { id: item.id, active: !item.active })
    if (error) { toast.error(saveErrorMessage(error)); return }
    load()
  }

  if (list.status !== 'ready') return <LoadStatus error={list.status === 'error' ? { what: 'tus servicios', onRetry: retryLoad } : undefined} />

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Servicios</h1>
          <p className="mt-1 text-sm text-muted-foreground">Lo que ofrecés a tus clientes.</p>
        </div>
        <Button ref={addRef} id="add-servicios" onClick={openNew} size="sm" className="gap-1.5">
          <Plus size={15} /> Agregar
        </Button>
      </div>

      <SectionIssues section="servicios" />

      {isOverMaxItems(items.length, CONTRACT.maxItems.services) && (
        <p className="text-sm text-destructive">Máximo {CONTRACT.maxItems.services} servicios: se guardan igual, pero hay que dejar {CONTRACT.maxItems.services} para publicar.</p>
      )}

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          Todavía no hay servicios. ¡Agregá el primero!
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-3">
                <div className="min-w-0">
                  <p className="font-medium text-sm text-foreground truncate">{item.title}</p>
                  {item.description && (
                    <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">{item.description}</p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <Switch checked={item.active ?? false} onCheckedChange={() => handleToggle(item)} aria-label={`${item.title || 'servicio'}: en la web`} />
                    En la web
                  </label>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="text-muted-foreground" id={`item-${item.id}`} onClick={() => openEdit(item)} aria-label={`Editar ${item.title || 'servicio'}`}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => setConfirmId(item.id)} aria-label={`Eliminar ${item.title || 'servicio'}`}>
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
            <DialogTitle>{editing ? 'Editar servicio' : 'Nuevo servicio'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex min-h-0 flex-col">
            <DialogBody>
            <div className="space-y-2">
              <Label htmlFor="title">Nombre del servicio</Label>
              <LimitedField id="title" value={form.title} onChange={(v) => setForm((f) => ({ ...f, title: v }))} limit={L['services[].title']} placeholder={examplesFor(template).service} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc">Descripción</Label>
              <LimitedField id="desc" multiline rows={2} value={form.description} onChange={(v) => setForm((f) => ({ ...f, description: v }))} limit={L['services[].description']} placeholder="Breve descripción del servicio..." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="svc-icon">Ícono</Label>
              <NativeSelect id="svc-icon" value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}>
                <option value="">Pendiente de elegir…</option>
                {form.icon && !(CONTRACT.icons as readonly string[]).includes(form.icon) && (
                  <option value={form.icon}>{form.icon} (no está en la lista: elegí otro)</option>
                )}
                {CONTRACT.icons.map((name) => <option key={name} value={name}>{name}</option>)}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="svc-order">Orden</Label>
              <Input id="svc-order" type="number" min={0} value={form.order} onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))} className="w-24" />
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
          <DialogHeader><DialogTitle>¿Eliminar servicio?</DialogTitle></DialogHeader>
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

export default function ServiciosPage() {
  return (
    <SiteConfigGate>
      {(siteId, config) => (sectionsFor(config?.template ?? 'landing').includes('servicios') ? <ServiciosEditor siteId={siteId} template={config?.template ?? 'landing'} /> : <SectionNotUsed />)}
    </SiteConfigGate>
  )
}
