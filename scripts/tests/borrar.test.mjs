// Prueba del borrado de clientes (spec 006). Corre contra la base real de `.env.local`,
// y SOLO si es PylarLabs (si no, se detiene antes de escribir nada).
// Prefijo propio `zz-borrar-`: la limpieza solo toca lo suyo y nunca a «Instinto Canino» ni «Prueba Producción».
// Uso: npm run test:db
import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { deleteClient } from '../../src/lib/clients/delete.ts'
import { makeDeployReader } from './helpers/deploy-reader.mjs'
import { listClients } from '../../src/lib/clients/onboarding.ts'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const EXPECTED_HOST = 'eplnsjdvjawwijokoerk.supabase.co'
const PREFIX = 'zz-borrar-'
const EMAIL_DOMAIN = '@example.com'
const BUCKET = 'images'
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } }
const CHILD_TABLES = ['gallery', 'services', 'products', 'testimonials', 'site_deploy']

const ctx = {}
const sid = (label) => `${PREFIX}${ctx.runId}-${label}`
const mail = (label) => `${PREFIX}${ctx.runId}-${label}${EMAIL_DOMAIN}`

// Cliente de administración de la prueba: el real, con fallos a pedido.
function facade(real, f = {}) {
  const boom = (m) => ({ data: null, error: { message: `fallo simulado: ${m}` } })
  const a = real.auth.admin
  return {
    from(table) {
      const q = real.from(table)
      if (table !== 'site_config') return q
      return {
        select: (...x) => q.select(...x),
        delete: () => (f.configDelete ? { eq: () => ({ select: async () => boom('borrar datos del negocio') }) } : q.delete()),
      }
    },
    auth: { admin: { listUsers: (p) => a.listUsers(p), deleteUser: (id) => (f.userDelete ? Promise.resolve(boom('borrar usuario')) : a.deleteUser(id)) } },
    storage: {
      from: (b) => {
        const s = real.storage.from(b)
        return {
          list: (...x) => (f.list ? Promise.resolve(boom('listar archivos')) : s.list(...x)),
          remove: (...x) => (f.remove ? Promise.resolve(boom('borrar archivos')) : s.remove(...x)),
        }
      },
    },
  }
}

// Recorrido propio de la prueba (independiente del código que se prueba): todas las rutas bajo un prefijo.
async function listAll(prefix) {
  const out = []
  const { data, error } = await ctx.svc.storage.from(BUCKET).list(prefix, { limit: 1000 })
  assert.ifError(error)
  for (const e of data) {
    if (e.id === null) out.push(...(await listAll(`${prefix}/${e.name}`)))
    else out.push(`${prefix}/${e.name}`)
  }
  return out.sort()
}

async function usersOfSite(siteId) {
  const { data, error } = await ctx.svc.auth.admin.listUsers({ page: 1, perPage: 1000 })
  assert.ifError(error)
  return data.users.filter((u) => u.app_metadata?.site_id === siteId).map((u) => u.id).sort()
}

async function rowsOf(siteId) {
  const out = {}
  for (const t of ['site_config', ...CHILD_TABLES]) {
    const { data, error } = await ctx.svc.from(t).select('*').eq('site_id', siteId)
    assert.ifError(error)
    out[t] = data
  }
  return out
}

// Todo lo que pertenece a un sitio: usuarios, archivos y filas.
const snapshot = async (siteId) => ({ users: await usersOfSite(siteId), files: await listAll(siteId), rows: await rowsOf(siteId) })

async function assertGone(siteId) {
  const s = await snapshot(siteId)
  assert.deepEqual(s.users, [], 'quedó un usuario')
  assert.deepEqual(s.files, [], 'quedaron archivos')
  for (const [t, rows] of Object.entries(s.rows)) assert.equal(rows.length, 0, `quedaron filas en ${t}`)
}

// Crea un sitio completo: negocio, hijos, entrega, usuario y archivos en subcarpetas.
async function makeSite(label, { deploy = false, user = true, admin = false, name = `Negocio ${label}`, files = ['logo', 'hero', 'gallery/1.png', 'gallery/2.png', 'catalogo/a/1.png'] } = {}) {
  const siteId = sid(label)
  const svc = ctx.svc
  assert.ifError((await svc.from('site_config').insert({ site_id: siteId, business_name: name })).error)
  assert.ifError((await svc.from('gallery').insert({ site_id: siteId, image_url: 'x' })).error)
  assert.ifError((await svc.from('services').insert({ site_id: siteId, title: 's' })).error)
  assert.ifError((await svc.from('products').insert({ site_id: siteId, name: 'p' })).error)
  assert.ifError((await svc.from('testimonials').insert({ site_id: siteId, author_name: 't' })).error)
  if (deploy) {
    const d = typeof deploy === 'object' ? deploy : {}
    assert.ifError((await svc.from('site_deploy').insert({ site_id: siteId, github_repo: 'zz/repo', vercel_project_id: 'prj_zz', deploy_hook: 'https://hook.example/secret', ...d })).error)
  }
  let userId = null
  if (user) {
    const app_metadata = { site_id: siteId, ...(admin ? { role: 'admin' } : {}) }
    const { data, error } = await svc.auth.admin.createUser({ email: mail(label), password: randomUUID(), email_confirm: true, app_metadata })
    assert.ifError(error)
    userId = data.user.id
  }
  for (const f of files) assert.ifError((await svc.storage.from(BUCKET).upload(`${siteId}/${f}`, PNG, { contentType: 'image/png', upsert: true })).error)
  return { siteId, userId }
}

async function sweep() {
  const svc = ctx.svc
  for (let page = 1; ; page++) {
    const { data, error } = await svc.auth.admin.listUsers({ page, perPage: 200 })
    assert.ifError(error)
    for (const u of data.users) if (u.email?.startsWith(PREFIX) && u.email.endsWith(EMAIL_DOMAIN)) assert.ifError((await svc.auth.admin.deleteUser(u.id)).error)
    if (data.users.length < 200) break
  }
  const { data: folders, error } = await svc.storage.from(BUCKET).list('', { limit: 1000 })
  assert.ifError(error)
  let left = 0
  for (const f of folders.filter((x) => x.name.startsWith(PREFIX))) {
    const paths = await listAll(f.name)
    if (paths.length) assert.ifError((await svc.storage.from(BUCKET).remove(paths)).error)
    left += paths.length
  }
  const { data: rows, error: e2 } = await svc.from('site_config').delete().like('site_id', `${PREFIX}%`).select('site_id')
  assert.ifError(e2)
  return rows.length + left
}

describe('borrado de clientes (spec 006)', () => {
  before(async () => {
    assert.ok(SUPABASE_URL && SERVICE_KEY, 'Faltan variables de entorno de Supabase en .env.local')
    assert.equal(new URL(SUPABASE_URL).host, EXPECTED_HOST, `.env.local no apunta a PylarLabs (${EXPECTED_HOST}); no se escribe nada`)
    ctx.runId = randomUUID().slice(0, 8)
    ctx.svc = createClient(SUPABASE_URL, SERVICE_KEY, clientOptions)
    ctx.ok = facade(ctx.svc)
    ctx.deploys = makeDeployReader(ctx.svc)
    await sweep()
    // Control: otro cliente y un administrador que nunca deben cambiar.
    ctx.other = await makeSite('otro', { deploy: true })
    ctx.adminUser = (await ctx.svc.auth.admin.createUser({ email: mail('admin'), password: randomUUID(), email_confirm: true, app_metadata: { role: 'admin' } })).data.user
    ctx.before = { other: await snapshot(ctx.other.siteId), admin: (await ctx.svc.auth.admin.getUserById(ctx.adminUser.id)).data.user }
  })

  after(async () => {
    await sweep()
    assert.equal(await sweep(), 0, 'Quedaron restos de prueba')
  })

  async function controlsUntouched() {
    assert.deepEqual(await snapshot(ctx.other.siteId), ctx.before.other, 'cambió el otro cliente')
    const admin = (await ctx.svc.auth.admin.getUserById(ctx.adminUser.id)).data.user
    assert.ok(admin, 'se borró al administrador')
    assert.deepEqual(admin.app_metadata, ctx.before.admin.app_metadata)
  }

  // ── RF-5, RF-7, RF-8 · borrado completo ────────────────────────────────────

  test('RF-5, RF-7: borra usuario, archivos de varias subcarpetas, fila e hijas, y devuelve repositorio y proyecto', async () => {
    const { siteId } = await makeSite('completo', { deploy: true })
    assert.equal((await snapshot(siteId)).files.length, 5)
    const res = await deleteClient(ctx.ok, siteId, ctx.deploys)
    assert.deepEqual(res, { status: 'deleted', repo: 'zz/repo', projectId: 'prj_zz' })
    await assertGone(siteId)
    await controlsUntouched()
  })

  test('RF-7: sin datos de entrega devuelve repositorio y proyecto en null', async () => {
    const { siteId } = await makeSite('sinentrega')
    assert.deepEqual(await deleteClient(ctx.ok, siteId, ctx.deploys), { status: 'deleted', repo: null, projectId: null })
    await assertGone(siteId)
  })

  test('RF-5: con una página chica recorre todos los archivos (paginación) y subcarpetas', async () => {
    const files = Array.from({ length: 7 }, (_, i) => `gallery/${i}.png`).concat(['catalogo/x/1.png', 'catalogo/x/2.png', 'catalogo/y/1.png', 'logo'])
    const { siteId } = await makeSite('paginas', { files })
    assert.equal((await snapshot(siteId)).files.length, 11)
    assert.equal((await deleteClient(ctx.ok, siteId, ctx.deploys, { pageSize: 2 })).status, 'deleted')
    await assertGone(siteId)
  })

  test('RF-5: sin usuario y sin archivos también se borra', async () => {
    const { siteId } = await makeSite('vacio', { user: false, files: [] })
    assert.equal((await deleteClient(ctx.ok, siteId, ctx.deploys)).status, 'deleted')
    await assertGone(siteId)
  })

  test('RF-15: una entrega en estado «publicando» se borra igual', async () => {
    const { siteId } = await makeSite('publicando', { deploy: { status: 'publishing', locked_at: new Date().toISOString() } })
    assert.equal((await deleteClient(ctx.ok, siteId, ctx.deploys)).status, 'deleted')
    await assertGone(siteId)
  })

  test('RF-8: solo se borra el cliente elegido; otro cliente y un administrador quedan idénticos', async () => {
    const { siteId } = await makeSite('aislado', { deploy: true })
    assert.equal((await deleteClient(ctx.ok, siteId, ctx.deploys)).status, 'deleted')
    await controlsUntouched()
  })

  // ── RF-8 · ids inválidos ───────────────────────────────────────────────────

  for (const bad of ['', ' ', '.', '..', '../x', 'a/b', 'a b', `${PREFIX}x/..`, 'ñ']) {
    test(`RF-8: el id ${JSON.stringify(bad)} no es válido y no toca nada`, async () => {
      const res = await deleteClient(ctx.ok, bad, ctx.deploys)
      assert.equal(res.status, 'not_found')
      await controlsUntouched()
    })
  }

  // ── RF-12 · administrador asignado ─────────────────────────────────────────

  test('RF-12: si un usuario del sitio es administrador no se borra nada', async () => {
    const { siteId } = await makeSite('esadmin', { deploy: true, admin: true })
    const before = await snapshot(siteId)
    const res = await deleteClient(ctx.ok, siteId, ctx.deploys)
    assert.equal(res.status, 'blocked_admin', JSON.stringify(res))
    assert.deepEqual(await snapshot(siteId), before)
  })

  // ── RF-11 · cliente inexistente ────────────────────────────────────────────

  test('RF-11: un cliente que no existe da not_found y no cambia nada', async () => {
    const res = await deleteClient(ctx.ok, sid('no-existe'), ctx.deploys)
    assert.equal(res.status, 'not_found')
    assert.match(res.message, /ya no existe/i)
    await controlsUntouched()
  })

  // ── RF-6, RF-9, RF-10 · fallos a medias ────────────────────────────────────

  test('RF-6: si falla borrar el usuario no se borra nada más y `left` lo dice; el reintento completa', async () => {
    const { siteId } = await makeSite('f-usuario', { deploy: true })
    const before = await snapshot(siteId)
    const res = await deleteClient(facade(ctx.svc, { userDelete: true }), siteId, ctx.deploys)
    assert.equal(res.status, 'failed')
    assert.ok(res.left.some((l) => /usuario/i.test(l)), JSON.stringify(res.left))
    assert.deepEqual(await snapshot(siteId), before)
    assert.equal((await deleteClient(ctx.ok, siteId, ctx.deploys)).status, 'deleted')
    await assertGone(siteId)
  })

  test('RF-6, RF-9, RF-10: si falla listar archivos el usuario ya no está, la fila sigue («sin usuario») y el reintento completa', async () => {
    const { siteId } = await makeSite('f-listar')
    const res = await deleteClient(facade(ctx.svc, { list: true }), siteId, ctx.deploys)
    assert.equal(res.status, 'failed')
    assert.ok(res.left.some((l) => /archivos|imágenes/i.test(l)), JSON.stringify(res.left))
    const s = await snapshot(siteId)
    assert.deepEqual(s.users, [])
    assert.equal(s.files.length, 5)
    assert.equal(s.rows.site_config.length, 1)
    const row = (await listClients(ctx.svc, ctx.deploys)).find((c) => c.siteId === siteId)
    assert.equal(row?.status, 'sin_usuario')
    assert.equal((await deleteClient(ctx.ok, siteId, ctx.deploys)).status, 'deleted')
    await assertGone(siteId)
  })

  test('RF-6, RF-10: si falla borrar archivos la fila sigue y el reintento completa', async () => {
    const { siteId } = await makeSite('f-archivos')
    const res = await deleteClient(facade(ctx.svc, { remove: true }), siteId, ctx.deploys)
    assert.equal(res.status, 'failed')
    const s = await snapshot(siteId)
    assert.deepEqual(s.users, [])
    assert.equal(s.files.length, 5)
    assert.equal(s.rows.site_config.length, 1)
    assert.equal((await deleteClient(ctx.ok, siteId, ctx.deploys)).status, 'deleted')
    await assertGone(siteId)
  })

  test('RF-6, RF-10: si falla borrar la fila, usuario y archivos ya no están y el reintento completa', async () => {
    const { siteId } = await makeSite('f-fila', { deploy: true })
    const res = await deleteClient(facade(ctx.svc, { configDelete: true }), siteId, ctx.deploys)
    assert.equal(res.status, 'failed')
    assert.ok(res.left.some((l) => /negocio|datos/i.test(l)), JSON.stringify(res.left))
    const s = await snapshot(siteId)
    assert.deepEqual(s.users, [])
    assert.deepEqual(s.files, [])
    assert.equal(s.rows.site_config.length, 1)
    assert.equal(s.rows.gallery.length, 1)
    assert.deepEqual(await deleteClient(ctx.ok, siteId, ctx.deploys), { status: 'deleted', repo: 'zz/repo', projectId: 'prj_zz' })
    await assertGone(siteId)
  })

  // ── RF-2, RF-17 ────────────────────────────────────────────────────────────

  test('RF-2: la lista trae repositorio e id de proyecto y NO el enlace de despliegue ni datos publicados', async () => {
    const { siteId } = await makeSite('lista', { deploy: { published_data: { secreto: 'zz-publicado' } }, files: [] })
    const sin = await makeSite('lista-sin', { files: [] })
    const rows = await listClients(ctx.svc, ctx.deploys)
    const row = rows.find((c) => c.siteId === siteId)
    assert.equal(row.repo, 'zz/repo')
    assert.equal(row.projectId, 'prj_zz')
    assert.deepEqual(Object.keys(row).sort(), ['businessName', 'email', 'ga4Id', 'hasHook', 'metaPixelId', 'plan', 'projectId', 'repo', 'siteId', 'status', 'template'])
    const json = JSON.stringify(rows)
    assert.ok(!json.includes('hook.example') && !json.includes('zz-publicado'), 'la lista filtra datos de entrega')
    const other = rows.find((c) => c.siteId === sin.siteId)
    assert.equal(other.repo, null)
    assert.equal(other.projectId, null)
    await deleteClient(ctx.ok, siteId, ctx.deploys)
    await deleteClient(ctx.ok, sin.siteId, ctx.deploys)
  })

  test('RF-17: dos borrados simultáneos del mismo cliente no dejan restos (uno deleted, el otro deleted o not_found)', async () => {
    const { siteId } = await makeSite('carrera', { deploy: true })
    const [a, b] = await Promise.all([deleteClient(ctx.ok, siteId, ctx.deploys), deleteClient(ctx.ok, siteId, ctx.deploys)])
    const statuses = [a.status, b.status].sort()
    assert.ok(statuses.includes('deleted'), JSON.stringify([a, b]))
    assert.ok(statuses.every((s) => s === 'deleted' || s === 'not_found'), JSON.stringify([a, b]))
    await assertGone(siteId)
    await controlsUntouched()
  })
})
