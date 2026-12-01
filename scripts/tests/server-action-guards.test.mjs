// T14 de la 005: las acciones de servidor se pueden llamar por fuera de la interfaz, así que TODA acción debe empezar por su guarda.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { checkAdmin, checkSiteUser } from '../../src/lib/auth/guards.ts'

// --- Comportamiento de las guardas (puras: reciben el usuario que devolvió Supabase) ---

test('checkAdmin: sin usuario rechaza como sesión vencida', () => {
  for (const u of [null, undefined]) {
    const r = checkAdmin(u)
    assert.equal(r.ok, false)
    assert.match(r.message, /sesión venció/)
  }
})

test('checkAdmin: un cliente (con sitio, sin rol) no pasa', () => {
  const r = checkAdmin({ id: 'u1', app_metadata: { site_id: 'sitio-a' } })
  assert.equal(r.ok, false)
  assert.match(r.message, /permiso/)
})

test('checkAdmin: el rol puesto en user_metadata (editable por el usuario) no cuenta', () => {
  assert.equal(checkAdmin({ id: 'u1', app_metadata: {}, user_metadata: { role: 'admin' } }).ok, false)
})

test('checkAdmin: app_metadata.role = admin pasa', () => {
  assert.deepEqual(checkAdmin({ id: 'u1', app_metadata: { role: 'admin' } }), { ok: true })
})

test('checkSiteUser: sin usuario rechaza como sesión vencida', () => {
  for (const u of [null, undefined]) {
    const r = checkSiteUser(u)
    assert.equal(r.ok, false)
    assert.match(r.message, /sesión venció/)
  }
})

test('checkSiteUser: sin site_id, o con uno vacío o que no es texto, rechaza', () => {
  for (const meta of [{}, { site_id: '' }, { site_id: 42 }, { site_id: null }, undefined]) {
    const r = checkSiteUser({ id: 'u1', app_metadata: meta })
    assert.equal(r.ok, false, JSON.stringify(meta))
    assert.match(r.message, /sitio asignado/)
  }
})

test('checkSiteUser: el site_id puesto en user_metadata (editable por el usuario) no cuenta', () => {
  assert.equal(checkSiteUser({ id: 'u1', app_metadata: {}, user_metadata: { site_id: 'sitio-b' } }).ok, false)
})

test('checkSiteUser: site_id en app_metadata pasa y devuelve sitio y usuario', () => {
  assert.deepEqual(checkSiteUser({ id: 'u1', app_metadata: { site_id: 'sitio-a' } }), { ok: true, siteId: 'sitio-a', userId: 'u1' })
})

// --- Guarda estructural: ninguna acción puede salir sin su guarda como primera sentencia ---

const ACTIONS_DIR = join(import.meta.dirname, '../../src')

function actionFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...actionFiles(p))
    else if (/\.(ts|tsx)$/.test(name) && /^\s*['"]use server['"]/.test(readFileSync(p, 'utf8'))) out.push(p)
  }
  return out
}

// Cada función exportada de un archivo 'use server' → el texto de su cuerpo hasta la siguiente export.
function exportedActions(source) {
  const parts = source.split(/^export\s+async\s+function\s+/m).slice(1)
  return parts.map((body) => ({ name: body.match(/^(\w+)/)[1], first: body.slice(body.search(/\{[ \t]*\r?\n/) + 1).replace(/\/\/.*$/gm, '').trim() }))
}

test('hay archivos de acciones que revisar (el recorrido no queda vacío)', () => {
  assert.ok(actionFiles(ACTIONS_DIR).length >= 2)
})

test('toda acción exportada de un archivo "use server" empieza por requireAdmin() o requireSiteUser()', () => {
  for (const file of actionFiles(ACTIONS_DIR)) {
    const actions = exportedActions(readFileSync(file, 'utf8'))
    assert.ok(actions.length > 0, `${file}: sin acciones exportadas`)
    for (const a of actions) {
      assert.match(a.first, /^const\s+auth\s*=\s*await\s+require(Admin|SiteUser)\(\)/, `${file} → ${a.name} no empieza por su guarda`)
    }
  }
})

test('las acciones de clientes usan requireAdmin y las de publicar requireSiteUser (no se cruzan)', () => {
  for (const file of actionFiles(ACTIONS_DIR)) {
    const esperada = file.includes(join('admin', 'clientes')) ? 'requireAdmin' : file.includes(join('admin', 'publicar')) ? 'requireSiteUser' : null
    if (!esperada) continue
    for (const a of exportedActions(readFileSync(file, 'utf8'))) {
      assert.ok(a.first.startsWith(`const auth = await ${esperada}()`), `${file} → ${a.name} debe usar ${esperada}`)
    }
  }
})
