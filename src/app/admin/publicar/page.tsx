'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Rocket } from 'lucide-react'
import { publish, retry, getStatus, getWebUrl } from './actions'
import { useGoToField } from '@/hooks/useGoToField'
import { setPublication } from '@/lib/publication-store'
import { anchorFor } from '@/lib/save-bar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import type { LocatedError } from '@/lib/publish/locate-errors'
import type { PublishResult, PublishStatus } from '@/lib/publish/publish'
import { formatPublishedAt, visibleResult } from '@/lib/publish/view'
import { cn } from '@/lib/utils'

const POLL_MS = 5000

function StatusLine({ status }: { status: PublishStatus | null }) {
  if (!status) return <p className="text-sm text-muted-foreground">Consultando el estado…</p>
  const when = status.publishedAt ? formatPublishedAt(status.publishedAt) : null
  switch (status.status) {
    case 'publishing':
      return <p className="flex items-center gap-2 text-sm text-foreground"><Loader2 size={15} className="animate-spin" />Hay una publicación en curso (puede ser de otra persona de tu sitio).</p>
    case 'saved':
      return <p className="flex items-center gap-2 text-sm text-foreground"><Loader2 size={15} className="animate-spin" />Datos guardados. Esperando a que tu web termine de construirse…</p>
    case 'published':
      // «Publicada» solo si lo guardado es lo publicado.
      if (status.publication === 'pending') return <p className="flex items-center gap-2 text-sm text-warning"><AlertCircle size={15} />Guardado, pero todavía no se ve en tu web.</p>
      if (status.publication !== 'up_to_date') return <p className="text-sm text-muted-foreground">{when ? `La última publicación fue el ${when}.` : 'Ya hubo una publicación.'}</p>
      return <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 size={15} />Tu web está publicada{when ? ` (versión del ${when})` : ''}.</p>
    case 'deploy_failed':
      return <p className="flex items-center gap-2 text-sm text-destructive"><AlertCircle size={15} />{status.message}</p>
    default:
      return <p className="text-sm text-muted-foreground">Todavía no hay una publicación en curso.</p>
  }
}

function ErrorList({ errors }: { errors: LocatedError[] }) {
  const goToField = useGoToField()
  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>No se publicó nada: hay {errors.length} {errors.length === 1 ? 'problema' : 'problemas'} para corregir</AlertTitle>
      <AlertDescription>
        <ul className="mt-2 space-y-3">
          {errors.map((e, i) => (
            <li key={i} className="text-sm">
              <p>{e.message}</p>
              <p className="flex flex-wrap gap-x-3">
                {e.locations.filter((l) => anchorFor(l, e.path)).map((l, j, all) => (
                  <Button key={j} type="button" variant="link" className="h-auto min-h-11 whitespace-normal px-0 text-left" aria-label={`Completar: ${l.field}${l.item ? ` (${l.item})` : ''}`} onClick={() => goToField(l, e.path)}>
                    Completar{all.length > 1 ? `: ${l.item ?? l.field}` : ''}
                  </Button>
                ))}
              </p>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}

function ResultNotice({ result }: { result: PublishResult }) {
  if (result.status === 'saved') return null
  if (result.status === 'errors') return <ErrorList errors={result.errors} />
  return (
    <Alert variant={result.status === 'deploy_failed' ? 'default' : 'destructive'}>
      <AlertCircle />
      <AlertDescription>{result.message}</AlertDescription>
    </Alert>
  )
}

export default function PublicarPage() {
  const [status, setStatus] = useState<PublishStatus | null>(null)
  const [result, setResult] = useState<PublishResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [webUrl, setWebUrl] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Pedir el estado y aplicarlo van separados: el estado se guarda dentro de un .then, no dentro del efecto.
  const apply = useCallback((r: Awaited<ReturnType<typeof getStatus>>) => {
    if (r.ok) { setStatus(r.status); setPublication({ publication: r.status.publication }); setError(null) } else setError(r.message)
  }, [])

  // El `.catch` además evita un error de consola al cerrar sesión (Next reejecuta los efectos contra /login).
  const refresh = useCallback(() => {
    getStatus().then(apply).catch(() => apply({ ok: false, message: 'No pudimos consultar el estado de tu web. Revisá tu conexión y probá de nuevo.' }))
  }, [apply])

  function retryStatus() {
    document.querySelector('main')?.focus()
    setError(null)
    refresh()
  }

  useEffect(() => { refresh() }, [refresh])

  const inProgress = status?.status === 'publishing' || status?.status === 'saved'
  useEffect(() => {
    if (!inProgress) return
    const id = setInterval(refresh, POLL_MS)
    return () => clearInterval(id)
  }, [inProgress, refresh])

  // Se pide al confirmarse la entrega, no en cada consulta; sin dirección no se muestra nada.
  const published = status?.status === 'published'
  useEffect(() => {
    if (!published || webUrl) return
    let active = true
    getWebUrl().then((url) => { if (active) setWebUrl(url) }).catch(() => {})
    return () => { active = false }
  }, [published, webUrl])

  const notice = result && visibleResult(result, status?.status)

  function run(action: typeof publish) {
    setResult(null)
    startTransition(async () => {
      try {
        const r = await action()
        if (r.ok) setResult(r.result); else setError(r.message)
        apply(await getStatus())
      } catch {
        setError('No se pudo completar la operación. Intentá de nuevo.')
      }
    })
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Publicar</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Guardar los cambios en cada sección no actualiza tu web: para que se vean, publicalos desde acá.
          Se publica siempre lo último que guardaste, no lo que esté a medio escribir en pantalla.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Estado de tu web</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {(status || !error) && <StatusLine status={status} />}
          {error && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>
                <p>{error}</p>
                <Button variant="outline" size="sm" className="mt-2" onClick={retryStatus}>Reintentar</Button>
              </AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => run(publish)} disabled={isPending || inProgress || !status} className="gap-2">
              {isPending ? <Loader2 size={15} className="animate-spin" /> : <Rocket size={15} />}
              {isPending ? 'Publicando…' : 'Publicar mis cambios'}
            </Button>
            {status?.canRetry && (
              <Button variant="outline" onClick={() => run(retry)} disabled={isPending}>Reintentar sin volver a validar</Button>
            )}
            {published && webUrl && (
              <a href={webUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: 'outline' }), 'gap-2')}>
                <ExternalLink size={15} />
                Ver mi web
                <span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            )}
          </div>
          {notice && <ResultNotice result={notice} />}
        </CardContent>
      </Card>
    </div>
  )
}
