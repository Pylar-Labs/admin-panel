'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useUser } from '@/hooks/useUser'
import { useActiveSite } from '@/hooks/useActiveSite'
import { changePlanAction, createClientAction, deleteClientAction, listClientsAction } from './actions'
import { confirmationMatches, expectedConfirmation } from '@/lib/clients/confirm-name'
import type { ClientRow } from '@/lib/clients/onboarding'
import { SaveButton } from '@/components/admin/SaveButton'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/admin/NativeSelect'
import { DEFAULT_PLAN, itemWords, OFFERED_TEMPLATES, PLAN_LABEL, PLAN_LIMIT, plansFor, TEMPLATE_LABEL, type Plan } from '@/lib/clients/template'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

const STATUS_LABEL: Record<ClientRow['status'], string> = {
  pendiente: 'Invitación pendiente',
  activo: 'Activo',
  sin_usuario: 'Sin usuario',
}

const planLabel = (plan: string | null) => (plan ? PLAN_LABEL[plan as Plan] ?? plan : 'Sin plan')

export default function ClientesPage() {
  const { isAdmin, loading } = useUser()
  const { active, setActive, clear } = useActiveSite()
  const router = useRouter()
  const [clients, setClients] = useState<ClientRow[] | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [template, setTemplate] = useState<string>('landing')
  const [plan, setPlan] = useState<string>(DEFAULT_PLAN)
  const [formError, setFormError] = useState<string | null>(null)
  // Mensaje de «nombre repetido»: mientras exista, el siguiente envío lleva la confirmación.
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null)
  const [leftover, setLeftover] = useState<string[]>([])
  const [isPending, startTransition] = useTransition()
  // Borrado (spec 006): el cliente tal como se veía al abrir el diálogo, lo escrito y el estado del trabajo.
  const [target, setTarget] = useState<ClientRow | null>(null)
  const [typed, setTyped] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<{ message: string; left: string[] } | null>(null)
  const [manualNote, setManualNote] = useState<{ repo: string | null; projectId: string | null } | null>(null)
  const confirmRef = useRef<HTMLInputElement>(null)
  // Cambio de plan: el cliente tal como se veía al abrir el diálogo y el plan elegido.
  const [planTarget, setPlanTarget] = useState<ClientRow | null>(null)
  const [newPlan, setNewPlan] = useState<string>(DEFAULT_PLAN)
  const [savingPlan, setSavingPlan] = useState(false)
  const [planError, setPlanError] = useState<string | null>(null)
  const planRef = useRef<HTMLSelectElement>(null)

  function applyList(result: Awaited<ReturnType<typeof listClientsAction>>) {
    if (result.ok) {
      setClients(result.clients)
      setListError(null)
    } else {
      setListError(result.message)
    }
  }

  useEffect(() => {
    if (!isAdmin) return
    let cancelled = false
    listClientsAction().then((result) => {
      if (!cancelled) applyList(result)
    })
    return () => {
      cancelled = true
    }
  }, [isAdmin])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    setLeftover([])
    startTransition(async () => {
      const result = await createClientAction({ email, businessName, confirmDuplicateName: confirmMessage !== null, template, plan })
      if (result.status === 'created') {
        toast.success(`Invitación enviada a ${result.email}`)
        setEmail('')
        setBusinessName('')
        setTemplate('landing')
        setPlan(DEFAULT_PLAN)
        setConfirmMessage(null)
        applyList(await listClientsAction())
        return
      }
      if (result.status === 'confirm_name') {
        setConfirmMessage(result.message)
        return
      }
      setConfirmMessage(null)
      setFormError(result.message)
      if (result.status === 'failed') setLeftover(result.left)
      if (result.status === 'failed' && result.left.length) applyList(await listClientsAction())
    })
  }

  function choose(client: ClientRow) {
    setActive({ siteId: client.siteId, businessName: client.businessName })
    router.push('/admin/negocio')
  }

  function openDelete(client: ClientRow) {
    setTarget(client)
    setTyped('')
    setDeleteError(null)
  }

  async function handleDelete() {
    if (!target || deleting) return
    const client = target
    setDeleting(true)
    setDeleteError(null)
    let result: Awaited<ReturnType<typeof deleteClientAction>>
    try {
      result = await deleteClientAction(client.siteId)
    } catch {
      result = { status: 'failed', message: 'No se pudo comprobar cómo terminó el borrado. Recargá la lista y, si el cliente sigue, reintentá.', left: [] }
    }
    setDeleting(false)
    if (result.status === 'deleted') {
      toast.success(`Cliente «${client.businessName || 'sin nombre'}» eliminado`)
      // Sale de la lista aunque falle la recarga.
      setClients((prev) => prev?.filter((c) => c.siteId !== client.siteId) ?? prev)
      if (active?.siteId === client.siteId) clear()
      if (result.repo || result.projectId) setManualNote({ repo: result.repo, projectId: result.projectId })
      setTarget(null)
    } else if (result.status === 'not_found') {
      toast.error(result.message)
      setTarget(null)
    } else {
      setTyped('')
      setDeleteError({ message: result.message, left: result.status === 'failed' ? result.left : [] })
    }
    applyList(await listClientsAction())
  }

  function openPlan(client: ClientRow) {
    setPlanTarget(client)
    const offered: readonly string[] = plansFor(client.template)
    setNewPlan(client.plan && offered.includes(client.plan) ? client.plan : DEFAULT_PLAN)
    setPlanError(null)
  }

  async function handlePlan() {
    if (!planTarget || savingPlan) return
    const client = planTarget
    setSavingPlan(true)
    setPlanError(null)
    let result: Awaited<ReturnType<typeof changePlanAction>>
    try {
      result = await changePlanAction(client.siteId, newPlan)
    } catch {
      result = { status: 'failed', message: 'No se pudo comprobar si el plan cambió. Recargá la lista y, si sigue igual, reintentá.' }
    }
    setSavingPlan(false)
    if (result.status === 'changed') {
      const { plan: saved } = result
      toast.success(`Plan de «${client.businessName || 'sin nombre'}» cambiado a ${PLAN_LABEL[saved]}`)
      // Se ve aunque falle la recarga.
      setClients((prev) => prev?.map((c) => (c.siteId === client.siteId ? { ...c, plan: saved } : c)) ?? prev)
      setPlanTarget(null)
    } else if (result.status === 'not_found') {
      toast.error(result.message)
      setPlanTarget(null)
    } else {
      setPlanError(result.message)
    }
    applyList(await listClientsAction())
  }

  if (loading) return null
  if (!isAdmin) {
    return (
      <div className="max-w-xl">
        <h1 className="text-xl font-semibold text-foreground">Clientes</h1>
        <p className="mt-2 text-sm text-muted-foreground">No tenés permiso para ver esta sección.</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Clientes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Dá de alta a un cliente nuevo o elegí uno para ver y editar sus datos.</p>
      </div>

      {manualNote && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
          <p className="min-w-0 break-words">
            Quedan por borrar a mano:
            {manualNote.repo && ` repositorio ${manualNote.repo}`}
            {manualNote.repo && manualNote.projectId && ','}
            {manualNote.projectId && ` proyecto de despliegue (id) ${manualNote.projectId}`}. Su web publicada sigue en línea.
          </p>
          <Button size="sm" variant="outline" onClick={() => setManualNote(null)}>
            Entendido
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Alta de cliente</CardTitle>
          <CardDescription>El cliente recibe un email para crear su contraseña. Vos no la ves ni la manejás.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="client-email">Email del cliente</Label>
              <Input
                id="client-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                disabled={isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-name">Nombre del negocio</Label>
              <Input
                id="client-name"
                value={businessName}
                onChange={(e) => {
                  setBusinessName(e.target.value)
                  setConfirmMessage(null)
                }}
                maxLength={100}
                autoComplete="off"
                disabled={isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-template">Template del sitio</Label>
              <NativeSelect
                id="client-template"
                value={template}
                onChange={(e) => {
                  setTemplate(e.target.value)
                  if (!(plansFor(e.target.value) as readonly string[]).includes(plan)) setPlan(DEFAULT_PLAN)
                }}
                disabled={isPending}
              >
                {OFFERED_TEMPLATES.map((t) => (
                  <option key={t} value={t}>{TEMPLATE_LABEL[t]}</option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-plan">Plan</Label>
              <NativeSelect id="client-plan" value={plan} onChange={(e) => setPlan(e.target.value)} disabled={isPending}>
                {plansFor(template).map((p) => (
                  <option key={p} value={p}>{PLAN_LABEL[p]}</option>
                ))}
              </NativeSelect>
            </div>
            {confirmMessage && (
              <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
                {confirmMessage}
              </p>
            )}
            {formError && (
              <div role="alert" className="text-sm text-destructive">
                <p>{formError}</p>
                {leftover.length > 0 && (
                  <ul className="mt-1 list-disc pl-5">
                    {leftover.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <SaveButton isPending={isPending} label={confirmMessage ? 'Confirmar y crear' : 'Crear cliente'} />
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mis clientes</CardTitle>
        </CardHeader>
        <CardContent>
          {listError ? (
            <p role="alert" className="text-sm text-destructive">{listError}</p>
          ) : clients === null ? (
            <p className="text-sm text-muted-foreground">Cargando…</p>
          ) : clients.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavía no hay clientes.</p>
          ) : (
            <ul className="divide-y divide-border">
              {clients.map((c) => (
                <li key={c.siteId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{c.businessName}</p>
                    <p className="truncate text-sm text-muted-foreground">{c.email ?? '—'}</p>
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-3">
                    <Badge variant="outline">{TEMPLATE_LABEL[c.template as keyof typeof TEMPLATE_LABEL] ?? c.template} · {planLabel(c.plan)}</Badge>
                    <Badge variant={c.status === 'activo' ? 'default' : 'secondary'}>{STATUS_LABEL[c.status]}</Badge>
                    <Button size="sm" variant="outline" onClick={() => choose(c)}>
                      Editar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openPlan(c)}>
                      Cambiar plan
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => openDelete(c)}>
                      Eliminar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={planTarget !== null}
        onOpenChange={(open) => {
          if (!open && !savingPlan) setPlanTarget(null)
        }}
      >
        <DialogContent showCloseButton={!savingPlan} initialFocus={planRef}>
          {planTarget && (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (newPlan !== planTarget.plan) void handlePlan()
              }}
            >
              <DialogHeader>
                <DialogTitle>Cambiar plan</DialogTitle>
                <DialogDescription render={<div className="space-y-2" />}>
                  <p className="break-words">
                    Cliente «{planTarget.businessName || 'sin nombre'}». Plan actual: {planLabel(planTarget.plan)}. Plan nuevo: {planLabel(newPlan)}.
                  </p>
                  <p>
                    No se borra nada.{' '}
                    {PLAN_LIMIT[newPlan as Plan] === 0
                      ? `${planLabel(newPlan)} no incluye ${itemWords(planTarget.template)[1]}: si tiene alguno activo, no va a poder publicar hasta desactivarlos.`
                      : `${planLabel(newPlan)} admite hasta ${PLAN_LIMIT[newPlan as Plan]} ${itemWords(planTarget.template)[1]} activos: si tiene más, no va a poder publicar hasta ajustarse.`}
                  </p>
                  {planTarget.template === 'restaurante' && planTarget.plan === 'negocio' && newPlan !== 'negocio' && (
                    <p>Su página propia deja de publicarse.</p>
                  )}
                  <p>La web publicada no cambia hasta que el cliente publique.</p>
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label htmlFor="new-plan">Plan nuevo</Label>
                <NativeSelect id="new-plan" ref={planRef} value={newPlan} onChange={(e) => setNewPlan(e.target.value)} disabled={savingPlan}>
                  {plansFor(planTarget.template).map((p) => (
                    <option key={p} value={p}>{PLAN_LABEL[p]}</option>
                  ))}
                </NativeSelect>
              </div>
              {planError && <p role="alert" className="text-sm text-destructive">{planError}</p>}
              <DialogFooter>
                <Button type="button" variant="outline" disabled={savingPlan} onClick={() => setPlanTarget(null)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={savingPlan || newPlan === planTarget.plan}>
                  {savingPlan ? 'Cambiando…' : 'Cambiar plan'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={target !== null}
        // Mientras trabaja no se puede cerrar (ni con Esc ni haciendo clic afuera).
        onOpenChange={(open) => {
          if (!open && !deleting) setTarget(null)
        }}
      >
        <DialogContent showCloseButton={!deleting} initialFocus={confirmRef}>
          {target && (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (confirmationMatches(typed, expectedConfirmation(target.businessName))) void handleDelete()
              }}
            >
              <DialogHeader>
                <DialogTitle>Eliminar cliente</DialogTitle>
                <DialogDescription render={<div className="space-y-2" />}>
                  <p>
                    Vas a eliminar a «{target.businessName || 'sin nombre'}» ({target.email ?? 'sin usuario'}). Se borran su usuario de acceso, sus imágenes y todos sus datos. No se puede deshacer.
                  </p>
                  <p>
                    Esto NO despublica su web ni borra su repositorio ni su proyecto de despliegue, y los datos ya publicados siguen en el repositorio. Si borrás el cliente con la web en línea, sus imágenes pueden dejar de verse.
                  </p>
                  {(target.repo || target.projectId) && (
                    <p className="break-words">
                      {target.repo && <>Repositorio: {target.repo}</>}
                      {target.repo && target.projectId && ' · '}
                      {target.projectId && <>Proyecto de despliegue (id): {target.projectId}</>}. Tendrás que borrarlos a mano.
                    </p>
                  )}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label htmlFor="confirm-delete">Para confirmar, escribí «{expectedConfirmation(target.businessName)}»</Label>
                <Input
                  id="confirm-delete"
                  ref={confirmRef}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  disabled={deleting}
                />
              </div>
              {deleteError && (
                <div role="alert" className="text-sm text-destructive">
                  <p>{deleteError.message}</p>
                  {deleteError.left.length > 0 && (
                    <>
                      <p className="mt-1">Quedó sin borrar:</p>
                      <ul className="list-disc pl-5">
                        {deleteError.left.map((l) => (
                          <li key={l}>{l}</li>
                        ))}
                      </ul>
                      <p className="mt-1">Podés volver a confirmar para reintentar.</p>
                    </>
                  )}
                </div>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" disabled={deleting} onClick={() => setTarget(null)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="destructive" disabled={deleting || !confirmationMatches(typed, expectedConfirmation(target.businessName))}>
                  {deleting ? 'Eliminando…' : 'Eliminar cliente'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
