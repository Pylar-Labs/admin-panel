'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { useActiveSite } from '@/hooks/useActiveSite'
import { changePlanAction, createClientAction, createWebAction, deleteClientAction, listClientsAction, setAnalyticsAction } from './actions'
import { confirmationMatches, expectedConfirmation } from '@/lib/clients/confirm-name'
import type { ClientRow } from '@/lib/clients/onboarding'
import { SaveButton } from '@/components/admin/SaveButton'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/admin/NativeSelect'
import { DEFAULT_PLAN, itemWords, OFFERED_TEMPLATES, parseAnalytics, PLAN_LABEL, PLAN_LIMIT, plansFor, TEMPLATE_LABEL, type Plan } from '@/lib/clients/template'
import { Label } from '@/components/ui/label'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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
  // Creación de la web, por sitio: en curso, o el último aviso o error (`retry`: quedó algo por completar).
  const [web, setWeb] = useState<Record<string, { busy: boolean; message: string | null; retry?: boolean }>>({})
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
  // Analítica: el cliente tal como se veía al abrir el diálogo y lo escrito.
  const [statsTarget, setStatsTarget] = useState<ClientRow | null>(null)
  const [ga4, setGa4] = useState('')
  const [pixel, setPixel] = useState('')
  const [savingStats, setSavingStats] = useState(false)
  const [statsError, setStatsError] = useState<string | null>(null)
  const ga4Ref = useRef<HTMLInputElement>(null)
  // El error de un campo aparece al salir de él o al intentar guardar; después se actualiza mientras se corrige.
  const [touched, setTouched] = useState({ ga4: false, pixel: false })
  const ga4Check = parseAnalytics(ga4, '')
  const pixelCheck = parseAnalytics('', pixel)
  const ga4Error = touched.ga4 && !ga4Check.ok ? ga4Check.message : null
  const pixelError = touched.pixel && !pixelCheck.ok ? pixelCheck.message : null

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

  async function createWeb(siteId: string, businessName: string) {
    if (web[siteId]?.busy) return
    setWeb((prev) => ({ ...prev, [siteId]: { busy: true, message: null } }))
    let result: Awaited<ReturnType<typeof createWebAction>>
    try {
      result = await createWebAction(siteId)
    } catch {
      result = { status: 'failed', message: 'No se pudo comprobar cómo terminó la creación de la web.' }
    }
    const label = `«${businessName || 'sin nombre'}»`
    let message: string | null
    if (result.status === 'ready') {
      message = result.warning
      if (message) toast.warning(`${label}: ${message}`)
      else toast.success(`Web de ${label} creada`)
      // Se ve aunque falle la recarga.
      const { repo, projectId, hasHook } = result
      setClients((prev) => prev?.map((c) => (c.siteId === siteId ? { ...c, repo, projectId, hasHook } : c)) ?? prev)
    } else if (result.status === 'not_found') {
      // Ya no hay cliente ni fila: el aviso queda hasta que se cierre (puede nombrar lo que hay que borrar a mano).
      message = null
      toast.error(`${label}: ${result.message}`, { duration: Infinity, closeButton: true })
    } else {
      message = `El cliente está creado, pero falta su web. ${result.message} Podés reintentar con «Crear web».`
      toast.error(`${label}: ${message}`)
    }
    setWeb((prev) => ({ ...prev, [siteId]: { busy: false, message, retry: message !== null } }))
    applyList(await listClientsAction())
  }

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
        // Sin `await`: el formulario queda libre. Las acciones de servidor van en cola: otra acción espera a que esta termine.
        void createWeb(result.siteId, result.businessName)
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

  function openStats(client: ClientRow) {
    setStatsTarget(client)
    setGa4(client.ga4Id ?? '')
    setPixel(client.metaPixelId ?? '')
    setStatsError(null)
    setTouched({ ga4: false, pixel: false })
  }

  async function handleStats() {
    if (!statsTarget || savingStats) return
    const client = statsTarget
    setSavingStats(true)
    setStatsError(null)
    let result: Awaited<ReturnType<typeof setAnalyticsAction>>
    try {
      result = await setAnalyticsAction(client.siteId, ga4, pixel)
    } catch {
      result = { status: 'failed', message: 'No se pudo comprobar si se guardó. Recargá la lista y, si sigue igual, reintentá.' }
    }
    setSavingStats(false)
    if (result.status === 'saved') {
      const { ga4Id, metaPixelId } = result
      toast.success(`Analítica de «${client.businessName || 'sin nombre'}» guardada`)
      // Se ve aunque falle la recarga.
      setClients((prev) => prev?.map((c) => (c.siteId === client.siteId ? { ...c, ga4Id, metaPixelId } : c)) ?? prev)
      setStatsTarget(null)
    } else if (result.status === 'not_found') {
      toast.error(result.message)
      setStatsTarget(null)
    } else {
      setStatsError(result.message)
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
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning-surface p-3 text-sm text-warning">
          <p className="min-w-0 break-words">
            Quedan por borrar a mano:
            {manualNote.repo && ` repositorio ${manualNote.repo}`}
            {manualNote.repo && !manualNote.projectId && ' (si llegó a crearse)'}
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
                aria-describedby={confirmMessage ? 'client-name-confirm' : undefined}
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
              <p id="client-name-confirm" role="alert" className="rounded-md border border-warning/40 bg-warning-surface p-3 text-sm text-warning">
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
                    {(c.ga4Id || c.metaPixelId) && <Badge variant="secondary">Con analítica</Badge>}
                    <Button size="sm" variant="outline" onClick={() => choose(c)}>
                      Editar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openPlan(c)}>
                      Cambiar plan
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openStats(c)}>
                      Analítica
                    </Button>
                    {(!c.repo || !c.projectId || !c.hasHook || web[c.siteId]?.busy || web[c.siteId]?.retry) && (
                      // `aria-disabled` y no `disabled`: mientras trabaja conserva el foco.
                      <Button size="sm" variant="outline" aria-busy={web[c.siteId]?.busy} aria-disabled={web[c.siteId]?.busy} onClick={() => void createWeb(c.siteId, c.businessName)}>
                        {web[c.siteId]?.busy ? (
                          <>
                            <Loader2 aria-hidden className="animate-spin" />
                            Creando la web…
                          </>
                        ) : (
                          'Crear web'
                        )}
                      </Button>
                    )}
                    <Button size="sm" variant="destructive" disabled={web[c.siteId]?.busy} onClick={() => openDelete(c)}>
                      Eliminar
                    </Button>
                  </div>
                  {/* Existe siempre para que el lector de pantalla anuncie lo que se escriba; vacía no ocupa lugar. */}
                  <p role="status" className={web[c.siteId]?.message ? 'w-full break-words text-sm text-muted-foreground' : 'sr-only'}>
                    {web[c.siteId]?.busy ? 'Creando la web…' : web[c.siteId]?.message}
                  </p>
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
              className="flex min-h-0 flex-col"
              onSubmit={(e) => {
                e.preventDefault()
                if (newPlan !== planTarget.plan) void handlePlan()
              }}
            >
              <DialogHeader>
                <DialogTitle>Cambiar plan</DialogTitle>
              </DialogHeader>
              <DialogBody>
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
              <div className="space-y-2">
                <Label htmlFor="new-plan">Plan nuevo</Label>
                <NativeSelect id="new-plan" ref={planRef} value={newPlan} onChange={(e) => setNewPlan(e.target.value)} disabled={savingPlan}>
                  {plansFor(planTarget.template).map((p) => (
                    <option key={p} value={p}>{PLAN_LABEL[p]}</option>
                  ))}
                </NativeSelect>
              </div>
              {planError && <p role="alert" className="text-sm text-destructive">{planError}</p>}
              </DialogBody>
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
        open={statsTarget !== null}
        onOpenChange={(open) => {
          if (!open && !savingStats) setStatsTarget(null)
        }}
      >
        <DialogContent showCloseButton={!savingStats} initialFocus={ga4Ref}>
          {statsTarget && (
            <form
              className="flex min-h-0 flex-col"
              onSubmit={(e) => {
                e.preventDefault()
                setTouched({ ga4: true, pixel: true })
                if (ga4Check.ok && pixelCheck.ok) void handleStats()
              }}
            >
              <DialogHeader>
                <DialogTitle>Analítica</DialogTitle>
              </DialogHeader>
              <DialogBody>
                <DialogDescription render={<div className="space-y-2" />}>
                  <p className="break-words">
                    Cliente «{statsTarget.businessName || 'sin nombre'}». Plan: {planLabel(statsTarget.plan)}. Dejá un campo vacío para quitarlo.
                  </p>
                  <p>Se aplica cuando el cliente vuelve a publicar. Con Esencial o sin plan se guarda, pero no se publica.</p>
                  <p>En la propiedad de Google Analytics 4 apagá la «medición mejorada»; si no, también medirá clics y desplazamiento.</p>
                </DialogDescription>
              <div className="space-y-2">
                <Label htmlFor="ga4-id">ID de Google Analytics 4</Label>
                <Input id="ga4-id" ref={ga4Ref} value={ga4} onChange={(e) => setGa4(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, ga4: true }))} aria-invalid={ga4Error ? true : undefined} aria-describedby={ga4Error ? 'ga4-help ga4-error' : 'ga4-help'} autoComplete="off" spellCheck={false} disabled={savingStats} />
                <p id="ga4-help" className="text-xs text-muted-foreground">Ejemplo: G-AB12CD34EF</p>
                {ga4Error && <p id="ga4-error" role="alert" className="text-sm text-destructive">{ga4Error}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="pixel-id">ID del Meta Pixel</Label>
                <Input id="pixel-id" inputMode="numeric" value={pixel} onChange={(e) => setPixel(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, pixel: true }))} aria-invalid={pixelError ? true : undefined} aria-describedby={pixelError ? 'pixel-help pixel-error' : 'pixel-help'} autoComplete="off" disabled={savingStats} />
                <p id="pixel-help" className="text-xs text-muted-foreground">Ejemplo: 123456789012345</p>
                {pixelError && <p id="pixel-error" role="alert" className="text-sm text-destructive">{pixelError}</p>}
              </div>
              {statsError && <p role="alert" className="text-sm text-destructive">{statsError}</p>}
              </DialogBody>
              <DialogFooter>
                <Button type="button" variant="outline" disabled={savingStats} onClick={() => setStatsTarget(null)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={savingStats}>
                  {savingStats ? 'Guardando…' : 'Guardar'}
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
              className="flex min-h-0 flex-col"
              onSubmit={(e) => {
                e.preventDefault()
                if (confirmationMatches(typed, expectedConfirmation(target.businessName))) void handleDelete()
              }}
            >
              <DialogHeader>
                <DialogTitle>Eliminar cliente</DialogTitle>
              </DialogHeader>
              <DialogBody>
                <DialogDescription render={<div className="space-y-2" />}>
                  <p>
                    Vas a eliminar a «{target.businessName || 'sin nombre'}» ({target.email ?? 'sin usuario'}). Se borran su usuario de acceso, sus imágenes y todos sus datos. No se puede deshacer.
                  </p>
                  <p>
                    Esto NO despublica su web ni borra su repositorio ni su proyecto de despliegue, y los datos ya publicados siguen en el repositorio. Si borrás el cliente con la web en línea, sus imágenes pueden dejar de verse.
                  </p>
                  {(target.repo || target.projectId) && (
                    <p className="break-words">
                      {/* Sin proyecto, el nombre puede estar solo reservado: no se afirma que el repositorio exista. */}
                      {target.repo && <>Repositorio{!target.projectId && ' (si llegó a crearse)'}: {target.repo}</>}
                      {target.repo && target.projectId && ' · '}
                      {target.projectId && <>Proyecto de despliegue (id): {target.projectId}</>}. Tendrás que borrarlos a mano.
                    </p>
                  )}
                </DialogDescription>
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
              </DialogBody>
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
