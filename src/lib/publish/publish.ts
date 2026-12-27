// Flujo de publicación (spec 002). Lógica pura con las dependencias inyectadas (base, GitHub, Vercel, reloj), para
// probarla sin red. NO importa nada del servidor: los adaptadores reales viven en `server-only` y se pasan desde la acción.
import { allowsAnalytics, buildSiteData } from './build-site-data.ts'
import type { SiteRows } from './build-site-data.ts'
import { locateErrors, errorsForSection } from './locate-errors.ts'
import type { ContractError, LocatedError, Section } from './locate-errors.ts'
import { itemWords, planLimitMessage } from '../clients/template.ts'
import { logFailure } from './log.ts'
import { sameContent } from './github.ts'

const LOCK_MS = 10 * 60_000 // una publicación sin terminar se libera a los 10 minutos (RF-7)
export const MSG_SAVED_NOT_LIVE = 'Datos guardados, la web aún no se actualizó.'
const MSG_DENIED_DELIVERY = `${MSG_SAVED_NOT_LIVE} Avisá a la agencia.`
const MSG_UNCONFIRMED = 'Datos enviados a tu web, pero no pudimos confirmar que se haya actualizado. Avisá a la agencia.'

export type Status = 'idle' | 'publishing' | 'saved' | 'published' | 'deploy_failed'
export type DeployRow = {
  site_id: string; deploy_hook: string | null; github_repo: string | null; github_branch: string; vercel_project_id: string | null
  status: Status; locked_at: string | null; started_at: string | null; published_data: Record<string, unknown> | null
  published_schema_version: string | null; published_at: string | null; published_by: string | null
  last_commit_sha: string | null; last_message: string | null
}
export type Deps = {
  now: () => number
  schemaVersion: string
  // Por template del sitio (`config.template`, ausente = landing). Sin esto se usan `schemaVersion` y `validate`.
  byTemplate?: Record<string, { schemaVersion: string; validate: Deps['validate'] }>
  validate: (data: unknown) => { ok: boolean; schemaVersion: string; errors: ContractError[] }
  ensureRow: (siteId: string) => Promise<void>
  // Toma el bloqueo con un único UPDATE condicionado; devuelve la fila anterior y la nueva, o null si hay otra en curso.
  acquire: (siteId: string, nowIso: string, cutoffIso: string) => Promise<{ prev: DeployRow; row: DeployRow } | null>
  restore: (siteId: string, prev: DeployRow) => Promise<void>
  // Con `when`, solo escribe si la fila sigue teniendo esos valores.
  update: (siteId: string, patch: Partial<DeployRow>, when?: Pick<DeployRow, 'status' | 'last_commit_sha'>) => Promise<void>
  saveVersion: (siteId: string, patch: Partial<DeployRow>) => Promise<void> // lanza si no se pudo guardar
  getRow: (siteId: string) => Promise<DeployRow | null>
  loadRows: (siteId: string) => Promise<SiteRows | null> // lo último guardado, con la sesión del usuario (RLS)
  github: {
    readSchemaVersion: (repo: string, branch: string) => Promise<string | null>
    writeData: (repo: string, branch: string, content: string, message: string) => Promise<{ changed: boolean; sha?: string }>
  }
  vercel: {
    latestDeployment: (projectId: string | null, opts: { sinceMs: number; sha: string | null }) => Promise<{ state: string } | null>
    trigger: (hook: string) => Promise<void>
    productionUrl: (projectId: string) => Promise<string | null>
  }
}

export type PublishResult =
  | { status: 'saved' }
  | { status: 'errors'; errors: LocatedError[] }
  | { status: 'busy' | 'no_config' | 'not_configured' | 'version_mismatch' | 'unavailable' | 'save_failed' | 'deploy_failed'; message: string }

// Contrato (versión y validador) del template del sitio; lanza si no hay uno para ese template.
export function resolveContract(deps: Pick<Deps, 'schemaVersion' | 'validate' | 'byTemplate'>, template: string | null | undefined) {
  const key = template ?? 'landing'
  const contract = deps.byTemplate ? (Object.hasOwn(deps.byTemplate, key) ? deps.byTemplate[key] : undefined) : deps
  if (!contract) throw new Error(`Template sin contrato: ${key}`)
  return contract
}

// Todo lo que impide publicar: errores del contrato y tope del plan. Lo usan el aviso y el bloqueo, para que no difieran.
function publishIssues(rows: SiteRows, errors: ContractError[], { data, sources }: ReturnType<typeof buildSiteData>): LocatedError[] {
  const { plan, template } = rows.config
  const located = locateErrors(errors, data, sources, template)
  // `sources` tiene una entrada por producto que sale publicado, o sea por cada uno activo.
  const message = planLimitMessage(plan, template, Object.values(sources).filter((s) => s.table === 'products').length)
  if (!message) return located
  return [...located, {
    path: template === 'restaurante' ? 'menu' : 'products', code: 'plan_limit', message,
    locations: [{ section: 'catalogo', field: `Lista de ${itemWords(template)[1]}` }],
  }]
}

// Problemas de lo guardado respecto del contrato del template y del plan; con `section`, solo los de esa sección (RF-12).
export function sectionIssues(deps: Pick<Deps, 'schemaVersion' | 'validate' | 'byTemplate'>, rows: SiteRows, section?: Section): LocatedError[] {
  const contract = resolveContract(deps, rows.config.template)
  const built = buildSiteData(rows)
  const issues = publishIssues(rows, contract.validate(built.data).errors, built)
  return section ? errorsForSection(issues, section) : issues
}

// ¿La versión ya guardada entra en el plan ACTUAL? Puede haber bajado desde que se publicó.
function fitsPlan(published: Record<string, unknown>, { plan, template }: SiteRows['config']): boolean {
  const { products, menu, page, plan: publishedPlan, analytics } = published as {
    products?: unknown; menu?: { categories?: unknown } | null; page?: unknown; plan?: string; analytics?: unknown
  }
  if (analytics !== undefined && !allowsAnalytics(plan)) return false
  if (!plan) return true
  if (plan !== 'negocio' && (publishedPlan === 'negocio' || page !== undefined)) return false
  // Una forma inesperada no se puede contar: no cumple (nunca lanza ni cuenta 0).
  const lists: unknown[] = products === undefined ? [] : [products]
  if (menu !== undefined) {
    if (!Array.isArray(menu?.categories)) return false
    lists.push(...menu.categories.map((c: { dishes?: unknown } | null) => c?.dishes))
  }
  if (!lists.every(Array.isArray)) return false
  return !planLimitMessage(plan, template, lists.flat().length)
}

const isMissingCredentials = (e: unknown) => e instanceof Error && e.name === 'MissingCredentials'

// Escribe el archivo en el repositorio de la web. Si no cambió (mismos datos) el repositorio ya los tiene: con enlace de
// despliegue se fuerza un build; sin enlace se confirma contra el despliegue del último commit (no es un error).
// Los datos ya están guardados: una falla aquí deja «datos guardados, la web aún no se actualizó» (RF-9).
async function deliver(siteId: string, row: DeployRow, data: Record<string, unknown>, deps: Deps, startedIso: string): Promise<PublishResult> {
  let sent = false
  try {
    const written = await deps.github.writeData(row.github_repo ?? '', row.github_branch, JSON.stringify(data, null, 2) + '\n', 'Publicar datos del sitio desde el panel')
    sent = true
    if (!written.changed && row.deploy_hook) await deps.vercel.trigger(row.deploy_hook)
    await deps.update(siteId, { status: 'saved', locked_at: null, started_at: startedIso, last_commit_sha: written.sha ?? null, last_message: null })
    return { status: 'saved' }
  } catch (e) {
    logFailure('entregar', siteId, e)
    const message = !isMissingCredentials(e) ? MSG_SAVED_NOT_LIVE : sent ? MSG_UNCONFIRMED : MSG_DENIED_DELIVERY
    await deps.update(siteId, { status: 'deploy_failed', locked_at: null, started_at: startedIso, last_message: message })
    return { status: 'deploy_failed', message }
  }
}

const BUSY = 'Ya hay una publicación en curso. Esperá a que termine.'
const NO_CONFIG = 'Tu sitio todavía no tiene configuración. Pedile a la agencia que la cree.'
const UNAVAILABLE = 'No se pudo publicar. Intentá de nuevo en unos minutos.'

// Crea la fila de entrega del sitio si falta. Un sitio sin configuración no puede tenerla (la base lo rechaza).
async function ensure(siteId: string, deps: Deps): Promise<PublishResult | null> {
  try {
    await deps.ensureRow(siteId)
    return null
  } catch (e) {
    return e instanceof Error && e.name === 'NoConfig'
      ? { status: 'no_config', message: NO_CONFIG }
      : { status: 'unavailable', message: UNAVAILABLE }
  }
}

export async function publishSite(siteId: string, userId: string, deps: Deps): Promise<PublishResult> {
  const nowMs = deps.now()
  const nowIso = new Date(nowMs).toISOString()
  const missing = await ensure(siteId, deps)
  if (missing) return missing
  const got = await deps.acquire(siteId, nowIso, new Date(nowMs - LOCK_MS).toISOString())
  if (!got) return { status: 'busy', message: BUSY }
  const { prev, row } = got
  // Cualquier salida antes de guardar devuelve el sitio a su estado anterior: no queda el bloqueo tomado.
  const abort = async (result: PublishResult) => { await deps.restore(siteId, prev); return result }
  let versionSaved = false
  try {
    const notConnected = () => abort({ status: 'not_configured', message: 'Tu web todavía no está conectada para publicar. Pedile a la agencia que la configure.' })
    if (!row.github_repo) return await notConnected()
    const web = await deps.github.readSchemaVersion(row.github_repo, row.github_branch)
    // Sin proyecto y sin web legible: el nombre quedó reservado pero la web no llegó a crearse.
    if (web === null && !row.vercel_project_id) return await notConnected()
    const mismatch = (panel: string) => abort({ status: 'version_mismatch', message: `La versión del contrato del panel (${panel}) no coincide con la de tu web (${web ?? 'desconocida'}). No se publicó nada: avisá a la agencia.` })
    const rows = await deps.loadRows(siteId) // el template del sitio decide con qué contrato se compara la versión
    if (!rows) return web !== deps.schemaVersion ? await mismatch(deps.schemaVersion) : await abort({ status: 'no_config', message: NO_CONFIG })
    const contract = resolveContract(deps, rows.config.template)
    if (web !== contract.schemaVersion) return await mismatch(contract.schemaVersion)
    const built = buildSiteData(rows)
    const { data } = built
    const report = contract.validate(data)
    const issues = publishIssues(rows, report.errors, built)
    if (!report.ok || issues.length) return await abort({ status: 'errors', errors: issues })
    try {
      await deps.saveVersion(siteId, { published_data: data, published_schema_version: report.schemaVersion, published_at: nowIso, published_by: userId })
    } catch {
      return await abort({ status: 'save_failed', message: 'No se pudo guardar la versión. No cambió nada: intentá de nuevo.' })
    }
    versionSaved = true
    return await deliver(siteId, row, data, deps, nowIso)
  } catch (e) {
    logFailure('publicar', siteId, e)
    // Con la versión ya guardada, volver a «publicado» afirmaría que la web la tiene.
    if (versionSaved) prev.status = 'deploy_failed'
    return await abort({
      status: 'unavailable',
      message: isMissingCredentials(e)
        ? 'El servidor no tiene credenciales válidas para publicar. Avisá a la agencia.'
        : UNAVAILABLE,
    })
  }
}

// Reintenta la entrega de la última versión guardada, sin volver a validar el contrato (RF-9); el plan sí se comprueba.
export async function retryDeploy(siteId: string, _userId: string, deps: Deps): Promise<PublishResult> {
  const nowMs = deps.now()
  const nowIso = new Date(nowMs).toISOString()
  const missing = await ensure(siteId, deps)
  if (missing) return missing
  const got = await deps.acquire(siteId, nowIso, new Date(nowMs - LOCK_MS).toISOString())
  if (!got) return { status: 'busy', message: BUSY }
  const { prev, row } = got
  if (!row.published_data || !row.github_repo) {
    await deps.restore(siteId, prev)
    return { status: 'not_configured', message: 'No hay datos guardados para reintentar. Publicá de nuevo.' }
  }
  let config: SiteRows['config']
  try {
    const rows = await deps.loadRows(siteId)
    if (!rows) throw new Error('sin configuración: no se puede leer el plan')
    config = rows.config
  } catch (e) {
    logFailure('entregar', siteId, e)
    await deps.restore(siteId, prev)
    return { status: 'unavailable', message: UNAVAILABLE }
  }
  if (!fitsPlan(row.published_data, config)) {
    await deps.restore(siteId, prev)
    return { status: 'not_configured', message: 'La última versión guardada incluye contenido que tu plan actual no permite. Publicá de nuevo.' }
  }
  return deliver(siteId, row, row.published_data, deps, nowIso)
}

// Lo guardado frente a lo publicado (S11): lo que dice la insignia. `unknown`: no se afirma nada.
export type Publication = 'pending' | 'publishing' | 'up_to_date' | 'failed' | 'unknown'
export type PublishStatus = { status: Status; message: string | null; publishedAt: string | null; canRetry: boolean; publication: Publication }

// `published_data` se guarda antes de entregar: «al día» solo con la entrega confirmada y el mismo archivo.
async function comparePublication(siteId: string, status: Status, published: DeployRow['published_data'], deps: Deps): Promise<Publication> {
  if (status === 'publishing') return 'publishing'
  if (status === 'deploy_failed') return 'failed'
  // `idle`: nunca publicada, o una publicación que quedó a medias (bloqueo vencido).
  if (status === 'idle' || !published) return 'pending'
  try {
    const rows = await deps.loadRows(siteId)
    if (!rows) return 'unknown'
    if (!sameContent(JSON.stringify(published), JSON.stringify(buildSiteData(rows).data))) return 'pending'
    return status === 'published' ? 'up_to_date' : 'publishing'
  } catch (e) {
    logFailure('comparar', siteId, e)
    return 'unknown'
  }
}

// Dirección pública de la web, solo con la entrega confirmada (antes se vería el contenido de ejemplo del template).
export async function getPublicUrl(siteId: string, deps: Deps): Promise<string | null> {
  try {
    const row = await deps.getRow(siteId)
    if (row?.status !== 'published' || !row.vercel_project_id) return null
    return await deps.vercel.productionUrl(row.vercel_project_id)
  } catch (e) {
    logFailure('direccion', siteId, e)
    return null
  }
}

// Estado que ven todos los usuarios del sitio. Nunca incluye enlaces, repositorio ni credenciales (RF-11).
// «Publicado» solo cuando Vercel confirma el despliegue (RF-10).
export async function getPublishStatus(siteId: string, deps: Deps): Promise<PublishStatus> {
  const row = await deps.getRow(siteId)
  if (!row) return { status: 'idle', message: null, publishedAt: null, canRetry: false, publication: 'pending' }
  const now = deps.now()
  let status = row.status
  let message = row.last_message
  if (status === 'publishing' && (!row.locked_at || Date.parse(row.locked_at) < now - LOCK_MS)) status = 'idle'
  if (status === 'saved') {
    const started = row.started_at ? Date.parse(row.started_at) : now
    let deployment: { state: string } | null = null
    let unanswered = false
    try {
      // Con un commit conocido alcanza con su sha: su despliegue puede ser anterior a esta publicación (mismos datos).
      deployment = await deps.vercel.latestDeployment(row.vercel_project_id, { sinceMs: row.last_commit_sha ? 0 : started, sha: row.last_commit_sha })
    } catch (e) {
      // Vercel no respondió: se sigue esperando (no se da por publicada ni por fallida).
      unanswered = true
      logFailure('confirmar', siteId, e)
      // Token rechazado: esperar no sirve. No se guarda: con el token arreglado la siguiente consulta confirma.
      if (isMissingCredentials(e)) return { status: 'deploy_failed', message: MSG_UNCONFIRMED, publishedAt: null, canRetry: false, publication: 'unknown' }
    }
    if (deployment?.state === 'READY') {
      await deps.update(siteId, { status: 'published', last_message: null }, { status: 'saved', last_commit_sha: row.last_commit_sha })
      status = 'published'
      message = null
    } else if (deployment?.state === 'ERROR' || deployment?.state === 'CANCELED' || now - started > LOCK_MS) {
      const seen = deployment ? `último estado ${deployment.state}` : unanswered ? 'Vercel no respondió a la última consulta' : 'sin despliegue para ese commit'
      const reason = deployment?.state === 'ERROR' || deployment?.state === 'CANCELED' ? `Vercel devolvió ${deployment.state}` : `venció el plazo, ${seen}`
      console.error(`[confirmar] site=${siteId} deploy_failed: ${reason}, commit=${row.last_commit_sha?.slice(0, 7) ?? '(sin SHA)'}`)
      await deps.update(siteId, { status: 'deploy_failed', last_message: MSG_SAVED_NOT_LIVE })
      status = 'deploy_failed'
      message = MSG_SAVED_NOT_LIVE
    }
  }
  const failed = status === 'deploy_failed' ? message ?? MSG_SAVED_NOT_LIVE : null
  const publication = await comparePublication(siteId, status, row.published_data, deps)
  return { status, message: failed, publishedAt: status === 'published' ? row.published_at : null, canRetry: failed !== null && failed !== MSG_DENIED_DELIVERY && failed !== MSG_UNCONFIRMED, publication }
}
