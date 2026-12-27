'use server'

import { createClient } from '@/lib/supabase/server'
import { requireSiteUser } from '@/lib/supabase/require-site-user'
import { makeDeps } from '@/lib/publish/server-deps'
import { logFailure } from '@/lib/publish/log'
import { publishSite, retryDeploy, getPublishStatus, getPublicUrl, sectionIssues } from '@/lib/publish/publish'
import type { PublishResult, PublishStatus } from '@/lib/publish/publish'
import type { LocatedError, Section } from '@/lib/publish/locate-errors'

// Todas las acciones empiezan por requireSiteUser(): se pueden invocar por fuera de la interfaz y NINGUNA recibe el sitio
// como parámetro (sale de la sesión). Nunca devuelven enlaces, repositorios ni tokens; la única excepción es la dirección
// pública de la web (`getWebUrl`).
type Failed = { ok: false; message: string }
type PublishAction = { ok: true; result: PublishResult } | Failed
type StatusAction = { ok: true; status: PublishStatus } | Failed
type IssuesAction = { ok: true; issues: LocatedError[] } | Failed

const UNAVAILABLE: Failed = { ok: false, message: 'No se pudo completar la operación. Intentá de nuevo en unos minutos.' }
const SECTIONS: Section[] = ['negocio', 'servicios', 'catalogo', 'testimonios', 'imagenes', 'redes', 'pagina']

export async function publish(): Promise<PublishAction> {
  const auth = await requireSiteUser()
  if (!auth.ok) return auth
  try {
    return { ok: true, result: await publishSite(auth.siteId, auth.userId, makeDeps(await createClient())) }
  } catch {
    return UNAVAILABLE
  }
}

export async function retry(): Promise<PublishAction> {
  const auth = await requireSiteUser()
  if (!auth.ok) return auth
  try {
    return { ok: true, result: await retryDeploy(auth.siteId, auth.userId, makeDeps(await createClient())) }
  } catch {
    return UNAVAILABLE
  }
}

export async function getStatus(): Promise<StatusAction> {
  const auth = await requireSiteUser()
  if (!auth.ok) return auth
  try {
    return { ok: true, status: await getPublishStatus(auth.siteId, makeDeps(await createClient())) }
  } catch {
    return UNAVAILABLE
  }
}

// Aparte de getStatus, que se consulta cada pocos segundos y no lleva enlaces (S11).
export async function getWebUrl(): Promise<string | null> {
  const auth = await requireSiteUser()
  if (!auth.ok) return null
  try {
    return await getPublicUrl(auth.siteId, makeDeps(await createClient()))
  } catch (e) {
    logFailure('direccion', auth.siteId, e)
    return null
  }
}

// Problemas de lo ya guardado respecto del contrato (RF-12): todos, o los de una sección.
export async function getSectionIssues(section?: Section): Promise<IssuesAction> {
  const auth = await requireSiteUser()
  if (!auth.ok) return auth
  if (section !== undefined && !SECTIONS.includes(section)) return UNAVAILABLE
  try {
    const deps = makeDeps(await createClient())
    const rows = await deps.loadRows(auth.siteId)
    return { ok: true, issues: rows ? sectionIssues(deps, rows, section) : [] }
  } catch {
    return UNAVAILABLE
  }
}
