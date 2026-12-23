// Borrado de un cliente (spec 006). Recibe el cliente de administración (clave de servidor) para poder probarlo
// desde Node. Solo debe usarse en el servidor. Orden fijo y reintentable: usuarios → archivos → fila del negocio
// (la base borra en cascada galería, servicios, catálogo, testimonios y entrega). La fila va al final a propósito:
// mientras quede algo pendiente el cliente sigue en la lista y se puede reintentar.
import type { SupabaseClient } from '@supabase/supabase-js'
import { allUsers, type DeployReader } from './onboarding.ts'

const BUCKET = 'images'
const BATCH = 100

export type DeleteResult =
  | { status: 'deleted'; repo: string | null; projectId: string | null }
  | { status: 'not_found'; message: string }
  | { status: 'blocked_admin'; message: string }
  // `left`: lo que quedó sin borrar.
  | { status: 'failed'; message: string; left: string[] }

const NOT_FOUND: DeleteResult = { status: 'not_found', message: 'Ese cliente ya no existe.' }
const L_FILES = 'las imágenes del cliente'
const L_ROWS = 'los datos del negocio y todo lo que depende de ellos'

// Solo letras, números, punto, guion y guion bajo; nunca vacío, `.` ni `..`: el id nunca puede salir de su carpeta.
export const validId =(id: string) => /^[A-Za-z0-9._-]+$/.test(id) && id !== '.' && id !== '..'

const failed = (left: string[]): DeleteResult => ({
  status: 'failed',
  message: 'No se pudo terminar de eliminar al cliente.',
  left,
})

async function safe<T>(run: () => PromiseLike<T> | T): Promise<T | { error: { message: string; status?: number; code?: string } }> {
  try {
    return await run()
  } catch (e) {
    return { error: { message: e instanceof Error ? e.message : String(e) } }
  }
}

// Todas las rutas de archivos bajo `<prefix>/`, con subcarpetas y paginación. Un error de listado lanza (nunca es «vacío»).
async function listFiles(admin: SupabaseClient, prefix: string, pageSize: number): Promise<string[]> {
  const out: string[] = []
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await admin.storage.from(BUCKET).list(prefix, { limit: pageSize, offset })
    if (error || !data) throw new Error(error?.message ?? 'sin datos')
    for (const e of data) {
      // Las subcarpetas no tienen id; los archivos sí.
      if (e.id === null) out.push(...(await listFiles(admin, `${prefix}/${e.name}`, pageSize)))
      else out.push(`${prefix}/${e.name}`)
    }
    if (data.length < pageSize) return out
  }
}

export async function deleteClient(admin: SupabaseClient, siteId: string, deploys: DeployReader, opts: { pageSize?: number } = {}): Promise<DeleteResult> {
  const id = String(siteId ?? '')
  if (!validId(id)) return NOT_FOUND
  const pageSize = opts.pageSize ?? 100

  // Paso 0: el sitio existe y se leen los datos de entrega ANTES de borrar nada (el aviso final los necesita).
  const site = await safe(() => admin.from('site_config').select('site_id').eq('site_id', id).maybeSingle())
  if (site.error) return failed([])
  if (!('data' in site) || !site.data) return NOT_FOUND
  const deploy = await safe(() => deploys.one(id))
  if ('error' in deploy) return failed([])
  const { repo, projectId } = deploy

  // Paso 1: usuarios del sitio (por app_metadata). Si alguno es administrador no se borra nada.
  let users
  try {
    users = (await allUsers(admin)).filter((u) => u.app_metadata?.site_id === id)
  } catch {
    return failed([])
  }
  if (users.some((u) => u.app_metadata?.role === 'admin')) {
    return { status: 'blocked_admin', message: 'Uno de los usuarios de este sitio es administrador, así que no se borró nada.' }
  }
  for (const [i, u] of users.entries()) {
    const r = await safe(() => admin.auth.admin.deleteUser(u.id))
    const err = r.error as { message: string; status?: number; code?: string } | null
    // Un usuario que ya no existe cuenta como borrado (otro borrado simultáneo o un reintento).
    if (err && err.status !== 404 && err.code !== 'user_not_found' && !/not found/i.test(err.message)) {
      return failed([...users.slice(i).map((x) => `el usuario ${x.email ?? x.id}`), L_FILES, L_ROWS])
    }
  }

  // Paso 2: archivos de `<id>/`. Cada ruta se comprueba contra el prefijo antes de borrarla.
  let paths: string[]
  try {
    paths = (await listFiles(admin, id, pageSize)).filter((p) => p.startsWith(`${id}/`))
  } catch {
    return failed([L_FILES, L_ROWS])
  }
  for (let i = 0; i < paths.length; i += BATCH) {
    const r = await safe(() => admin.storage.from(BUCKET).remove(paths.slice(i, i + BATCH)))
    if (r.error) return failed([L_FILES, L_ROWS])
  }

  // Paso 3: la fila del negocio, al final. Si no borró ninguna, otro borrado simultáneo se adelantó.
  const row = await safe(() => admin.from('site_config').delete().eq('site_id', id).select('site_id'))
  if (row.error) return failed([L_ROWS])
  if (!('data' in row) || !row.data?.length) return NOT_FOUND
  return { status: 'deleted', repo, projectId }
}
