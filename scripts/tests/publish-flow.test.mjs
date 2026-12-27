// Spec 002 (RF-1, RF-2, RF-6 a RF-10): el flujo de publicación con base, GitHub y Vercel falsos.
import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import { publishSite, retryDeploy, getPublishStatus, getPublicUrl, resolveContract, sectionIssues, MSG_SAVED_NOT_LIVE } from '../../src/lib/publish/publish.ts'
import { buildSiteData, tablesFor } from '../../src/lib/publish/build-site-data.ts'
import { visibleResult, formatPublishedAt } from '../../src/lib/publish/view.ts'
import { createGithub } from '../../src/lib/publish/github.ts'
import { createVercel, triggerDeploy } from '../../src/lib/publish/vercel.ts'
import { locateErrors } from '../../src/lib/publish/locate-errors.ts'
import * as landing from '../../src/lib/contract/vendor/landing/content/site.schema.ts'
import * as portfolio from '../../src/lib/contract/vendor/portfolio/content/site.schema.ts'
import * as profesional from '../../src/lib/contract/vendor/profesional/content/site.schema.ts'
import * as restaurante from '../../src/lib/contract/vendor/restaurante/content/site.schema.ts'

// index.ts importa sin extensión (no corre en node --test): mismo mapa a mano.
const VALIDATORS = { landing, portfolio, profesional, restaurante }
const { validateSite } = VALIDATORS.landing

const T0 = Date.parse('2026-11-25T12:00:00.000Z')
const MIN = 60_000
mock.method(console, 'error', () => {}) // los fallos forzados no ensucian la salida

const validRows = () => ({
  config: {
    site_id: 's', business_name: 'Negocio', tagline: 'Lema', description: 'Desc', language: 'es', whatsapp: '5491112345678', email: 'a@b.com',
    hero_title: 'Titular', hero_subtitle: 'Subtítulo', hero_cta_primary_label: 'Contactanos', hero_cta_primary_href: '#contacto',
    about_title: 'Quiénes somos', about_body: 'Texto', about_stats: [], about_highlights: [], currency: 'ARS', show_prices: true, group_by_category: false, section_titles: {},
  },
  services: [{ id: 'a', site_id: 's', title: 'Corte', description: 'd', icon: 'Star', order: 1, active: true }],
  products: [], testimonials: [],
})

// Fábrica de dependencias falsas: `state` permite forzar cada falla y `state.calls` registra el orden de las llamadas.
function make(over = {}) {
  const state = {
    now: T0, calls: [], webVersion: '2.4', unchanged: false, failSave: false, failCommit: false, failHook: false, deployment: null, vercelThrows: false, rows: validRows(),
    row: {
      site_id: 's', deploy_hook: 'https://hook.example/x', github_repo: 'o/r', github_branch: 'main', vercel_project_id: 'prj', status: 'published', locked_at: null,
      started_at: null, published_data: { anterior: true }, published_schema_version: '2.4', published_at: '2026-01-01T00:00:00.000Z', published_by: null, last_commit_sha: null, last_message: null,
    },
    ...over,
  }
  const log = (name) => state.calls.push(name)
  const deps = {
    now: () => state.now,
    schemaVersion: '2.4',
    validate: (data) => { log('validate'); return validateSite(data) },
    byTemplate: {
      landing: { schemaVersion: '2.4', validate: (data) => { log('validate'); return validateSite(data) } },
      portfolio: { schemaVersion: VALIDATORS.portfolio.SCHEMA_VERSION, validate: (data) => { log('validate'); return VALIDATORS.portfolio.validateSite(data) } },
      restaurante: { schemaVersion: VALIDATORS.restaurante.SCHEMA_VERSION, validate: (data) => { log('validate'); return VALIDATORS.restaurante.validateSite(data) } },
      profesional: { schemaVersion:VALIDATORS.profesional.SCHEMA_VERSION, validate: (data) => { log('validate'); return VALIDATORS.profesional.validateSite(data) } },
    },
    ensureRow: async () => log('ensureRow'),
    acquire: async (_site, nowIso, cutoffIso) => {
      log('acquire')
      const r = state.row
      if (r.status === 'publishing' && r.locked_at && r.locked_at >= cutoffIso) return null
      const prev = { ...r }
      state.row = { ...r, status: 'publishing', locked_at: nowIso }
      return { prev, row: state.row }
    },
    restore: async (_site, prev) => { log('restore'); state.row = { ...state.row, status: prev.status, locked_at: null } },
    update: async (_site, patch, when) => { log('update'); if (Object.entries(when ?? {}).some(([k, v]) => state.row[k] !== v)) return; state.row = { ...state.row, ...patch } },
    saveVersion: async (_site, patch) => { log('saveVersion'); if (state.failSave) throw new Error('db'); state.row = { ...state.row, ...patch } },
    getRow: async () => { log('getRow'); return state.row },
    loadRows: async () => { log('loadRows'); return state.rows },
    github: {
      readSchemaVersion: async () => { log('readSchemaVersion'); return state.webVersion },
      writeData: async (_repo, _branch, content) => { log('writeData'); if (state.failCommit) throw new Error('409'); state.lastContent = content; return state.unchanged ? { changed: false, sha: 'head123' } : { changed: true, sha: 'abc123' } },
    },
    vercel: {
      latestDeployment: async (_project, opts) => { log('latestDeployment'); state.lastQuery = opts; if (state.vercelThrows) throw new Error('vercel'); return state.deployment },
      trigger: async () => { log('trigger'); if (state.failHook) throw new Error('hook') },
    },
  }
  return { state, deps }
}
const publish = (m) => publishSite('s', 'user-1', m.deps)

test('RF-1: con datos válidos guarda la versión y entrega; queda «guardado», no «publicado»', async () => {
  const m = make()
  const r = await publish(m)
  assert.equal(r.status, 'saved')
  assert.equal(m.state.row.status, 'saved')
  assert.equal(m.state.row.published_schema_version, '2.4')
  assert.equal(m.state.row.published_by, 'user-1')
  assert.equal(m.state.row.last_commit_sha, 'abc123')
  assert.equal(m.state.row.started_at, new Date(T0).toISOString())
  assert.equal(m.state.row.locked_at, null)
  assert.deepEqual(JSON.parse(m.state.lastContent), m.state.row.published_data)
  assert.ok(m.state.lastContent.endsWith('\n'))
  assert.ok(m.state.calls.indexOf('saveVersion') < m.state.calls.indexOf('writeData'), 'primero se guarda, luego se entrega')
})

test('RF-2: con datos inválidos no se guarda ni se entrega, lo publicado no cambia y se devuelven todos los errores ubicados', async () => {
  const m = make()
  m.state.rows.config.business_name = ''
  m.state.rows.config.whatsapp = 'abc'
  m.state.rows.services[0].icon = 'Heart'
  m.state.rows.config.hero_cta_primary_href = '#productos'
  const r = await publish(m)
  assert.equal(r.status, 'errors')
  const codes = r.errors.map((e) => e.code)
  for (const c of ['required', 'invalid_whatsapp', 'unknown_icon', 'unknown_anchor']) assert.ok(codes.includes(c), `falta ${c}`)
  assert.ok(r.errors.every((e) => e.locations.length >= 1 && e.locations[0].section && e.locations[0].field))
  assert.ok(!m.state.calls.includes('saveVersion') && !m.state.calls.includes('writeData'))
  assert.deepEqual(m.state.row.published_data, { anterior: true })
  assert.equal(m.state.row.status, 'published', 'el estado anterior se restaura')
  assert.equal(m.state.row.locked_at, null)
})

test('RF-7: con una publicación en curso no entra otra; una vencida (10 min) sí', async () => {
  const fresh = make()
  fresh.state.row = { ...fresh.state.row, status: 'publishing', locked_at: new Date(T0 - 5 * MIN).toISOString() }
  assert.equal((await publish(fresh)).status, 'busy')
  assert.ok(!fresh.state.calls.includes('loadRows'))
  const stale = make()
  stale.state.row = { ...stale.state.row, status: 'publishing', locked_at: new Date(T0 - 11 * MIN).toISOString() }
  assert.equal((await publish(stale)).status, 'saved')
})

test('RF-6: la versión del contrato de la web distinta bloquea e indica ambas', async () => {
  const m = make({ webVersion: '2.2' })
  const r = await publish(m)
  assert.equal(r.status, 'version_mismatch')
  assert.match(r.message, /2\.4/)
  assert.match(r.message, /2\.2/)
  assert.ok(!m.state.calls.includes('saveVersion') && !m.state.calls.includes('writeData'))
  assert.equal(m.state.row.status, 'published')
})

test('alta-automatica: sin proyecto y sin web legible, «no está conectada»; un repositorio a mano sin proyecto publica igual', async () => {
  const reserved = make({ webVersion: null })
  reserved.state.row = { ...reserved.state.row, vercel_project_id: null }
  const r = await publish(reserved)
  assert.equal(r.status, 'not_configured')
  assert.match(r.message, /todavía no está conectada para publicar/)
  assert.equal(reserved.state.row.locked_at, null)

  const manual = make()
  manual.state.row = { ...manual.state.row, vercel_project_id: null }
  assert.equal((await publish(manual)).status, 'saved')
})

test('RF-6: si no se puede leer la versión de la web, también bloquea', async () => {
  const m = make({ webVersion: null })
  const r = await publish(m)
  assert.equal(r.status, 'version_mismatch')
  assert.match(r.message, /2\.4/)
  assert.ok(!m.state.calls.includes('saveVersion'))
})

test('sitio sin configuración y sitio sin datos de entrega: no publican y no dejan el bloqueo tomado', async () => {
  const none = make({ rows: null })
  assert.equal((await publish(none)).status, 'no_config')
  assert.equal(none.state.row.locked_at, null)
  assert.equal(none.state.row.status, 'published')
  const noRepo = make()
  noRepo.state.row = { ...noRepo.state.row, github_repo: null }
  const r = await publish(noRepo)
  assert.equal(r.status, 'not_configured')
  assert.equal(noRepo.state.row.locked_at, null)
})

test('sitio sin fila de configuración (la base lo rechaza al crear su fila de entrega): mensaje de «sin configuración»', async () => {
  const m = make()
  m.deps.ensureRow = async () => { const e = new Error('foreign key'); e.name = 'NoConfig'; throw e }
  const r = await publish(m)
  assert.equal(r.status, 'no_config')
  assert.match(r.message, /configuración/)
  assert.ok(!m.state.calls.includes('acquire'))
  const retry = await retryDeploy('s', 'user-1', m.deps)
  assert.equal(retry.status, 'no_config')
})

test('RF-8: lee lo último guardado una sola vez, después de tomar el bloqueo', async () => {
  const m = make()
  await publish(m)
  assert.equal(m.state.calls.filter((c) => c === 'loadRows').length, 1)
  assert.ok(m.state.calls.indexOf('acquire') < m.state.calls.indexOf('loadRows'))
})

test('RF-8: publicar dos veces lo mismo es válido: sin cambios en el repositorio se usa el enlace de despliegue', async () => {
  const m = make({ unchanged: true })
  const first = await publish(m)
  assert.equal(first.status, 'saved')
  assert.ok(m.state.calls.includes('trigger'))
  assert.equal(m.state.row.last_commit_sha, 'head123', 'se confirma contra el último commit del repositorio')
  const second = await publish(m)
  assert.equal(second.status, 'saved')
  assert.equal(m.state.calls.filter((c) => c === 'trigger').length, 2)
})

// Hallazgo 1 de la entrega real: los mismos datos sin enlace de despliegue NO son un error. El repositorio ya los tiene, así
// que se confirma contra el despliegue de su último commit (sin forzar uno nuevo).
test('RF-8: mismos datos y sin enlace de despliegue: se confirma con el despliegue del último commit y queda publicado', async () => {
  const m = make({ unchanged: true })
  m.state.row = { ...m.state.row, deploy_hook: null }
  const r = await publish(m)
  assert.equal(r.status, 'saved')
  assert.ok(!m.state.calls.includes('trigger'), 'sin enlace no hay nada que llamar')
  assert.equal(m.state.row.last_commit_sha, 'head123')
  m.state.deployment = { state: 'READY' }
  assert.equal((await getPublishStatus('s', m.deps)).status, 'published')
})

test('RF-9: mismos datos, sin enlace y el último commit del repositorio falló al construirse: la web no se actualizó', async () => {
  const m = make({ unchanged: true })
  m.state.row = { ...m.state.row, deploy_hook: null }
  await publish(m)
  m.state.deployment = { state: 'ERROR' }
  const s = await getPublishStatus('s', m.deps)
  assert.equal(s.status, 'deploy_failed')
  assert.equal(s.message, MSG_SAVED_NOT_LIVE)
})

test('al confirmar con un commit conocido se busca su despliegue sin límite de fecha (puede ser anterior a la publicación)', async () => {
  const m = make({ unchanged: true })
  m.state.row = { ...m.state.row, deploy_hook: null }
  await publish(m)
  await getPublishStatus('s', m.deps)
  assert.deepEqual(m.state.lastQuery, { sinceMs: 0, sha: 'head123' })
  const withHook = make({ unchanged: false })
  await publish(withHook)
  await getPublishStatus('s', withHook.deps)
  assert.equal(withHook.state.lastQuery.sha, 'abc123')
})

test('Hallazgo 3: tras un build roto y el repositorio ya reparado, reintentar sin enlace recupera (el último commit está sano)', async () => {
  const m = make({ failCommit: true })
  await publish(m)
  assert.equal(m.state.row.status, 'deploy_failed')
  m.state.failCommit = false
  m.state.unchanged = true // el repositorio ya trae estos datos
  m.state.row = { ...m.state.row, deploy_hook: null }
  assert.equal((await retryDeploy('s', 'user-1', m.deps)).status, 'saved')
  m.state.deployment = { state: 'READY' }
  assert.equal((await getPublishStatus('s', m.deps)).status, 'published')
})

test('RF-9: falla el commit: los datos quedan guardados, «la web aún no se actualizó», y el reintento no revalida', async () => {
  const m = make({ failCommit: true })
  const r = await publish(m)
  assert.equal(r.status, 'deploy_failed')
  assert.equal(r.message, MSG_SAVED_NOT_LIVE)
  assert.equal(m.state.row.status, 'deploy_failed')
  assert.ok(m.state.row.published_data.name === 'Negocio', 'la versión quedó guardada')
  const saved = m.state.row.published_data
  m.state.failCommit = false
  const validations = m.state.calls.filter((c) => c === 'validate').length
  const retry = await retryDeploy('s', 'user-1', m.deps)
  assert.equal(retry.status, 'saved')
  assert.equal(m.state.calls.filter((c) => c === 'validate').length, validations, 'el reintento no vuelve a validar')
  assert.deepEqual(JSON.parse(m.state.lastContent), saved)
  assert.equal(m.state.row.status, 'saved')
})

test('RF-9: falla el enlace de despliegue: mismo resultado', async () => {
  const m = make({ unchanged: true, failHook: true })
  const r = await publish(m)
  assert.equal(r.status, 'deploy_failed')
  assert.equal(r.message, MSG_SAVED_NOT_LIVE)
})

test('RF-9: si no se pudo guardar la versión, nada cambió ni se entregó', async () => {
  const m = make({ failSave: true })
  const before = JSON.stringify(m.state.row.published_data)
  const r = await publish(m)
  assert.equal(r.status, 'save_failed')
  assert.ok(!m.state.calls.includes('writeData'))
  assert.equal(JSON.stringify(m.state.row.published_data), before)
  assert.equal(m.state.row.status, 'published')
  assert.equal(m.state.row.locked_at, null)
})

test('faltan las credenciales del servidor: mensaje claro y el bloqueo se libera', async () => {
  const m = make()
  m.deps.github.readSchemaVersion = async () => { const e = new Error('falta GITHUB_TOKEN'); e.name = 'MissingCredentials'; throw e }
  const r = await publish(m)
  assert.equal(r.status, 'unavailable')
  assert.equal(m.state.row.locked_at, null)
  assert.equal(m.state.row.status, 'published')
})

test('RF-10: «publicado» solo cuando Vercel confirma el despliegue (READY)', async () => {
  const m = make()
  await publish(m)
  assert.equal((await getPublishStatus('s', m.deps)).status, 'saved', 'sin despliegue todavía sigue guardado')
  m.state.deployment = { state: 'BUILDING' }
  assert.equal((await getPublishStatus('s', m.deps)).status, 'saved')
  m.state.deployment = { state: 'READY' }
  const s = await getPublishStatus('s', m.deps)
  assert.equal(s.status, 'published')
  assert.equal(s.publishedAt, new Date(T0).toISOString())
  assert.equal(m.state.row.status, 'published')
})

test('RF-10: ERROR o CANCELED, o más de 10 minutos sin confirmar → la web no se actualizó', async () => {
  for (const state of ['ERROR', 'CANCELED']) {
    const m = make()
    await publish(m)
    m.state.deployment = { state }
    const s = await getPublishStatus('s', m.deps)
    assert.equal(s.status, 'deploy_failed')
    assert.equal(s.message, MSG_SAVED_NOT_LIVE)
  }
  const slow = make()
  await publish(slow)
  slow.state.now = T0 + 11 * MIN
  assert.equal((await getPublishStatus('s', slow.deps)).status, 'deploy_failed')
})

test('RF-10: si Vercel no responde, el estado no cambia (sigue guardado)', async () => {
  const m = make()
  await publish(m)
  m.state.vercelThrows = true
  assert.equal((await getPublishStatus('s', m.deps)).status, 'saved')
})

test('RF-7: el estado compartido muestra «en curso» y lo vencido (10 min) como libre', async () => {
  const m = make()
  m.state.row = { ...m.state.row, status: 'publishing', locked_at: new Date(T0 - 2 * MIN).toISOString() }
  assert.equal((await getPublishStatus('s', m.deps)).status, 'publishing')
  m.state.row = { ...m.state.row, locked_at: new Date(T0 - 11 * MIN).toISOString() }
  assert.equal((await getPublishStatus('s', m.deps)).status, 'idle')
})

test('RF-11: el estado no devuelve el enlace, el repositorio ni credenciales', async () => {
  const m = make()
  await publish(m)
  const text = JSON.stringify(await getPublishStatus('s', m.deps))
  for (const secret of ['hook.example', 'o/r', 'prj', 'abc123']) assert.ok(!text.includes(secret), `se filtró ${secret}`)
})

// panel-multi-template S2: el template del sitio decide el armado, el contrato y la versión.
const portfolioRows = (config = {}) => {
  const base = validRows()
  const { services: _s, ...rest } = base
  return {
    ...rest, services: [], testimonials: [],
    config: { ...base.config, template: 'portfolio', profession: 'Fotógrafa', cv_url: '', hero_image_url: 'https://x/h.png', show_prices: false, ...config },
    products: [
      { id: 'a', site_id: 's', name: 'Boda', description: 'd', image_url: 'https://x/a.png', link: 'https://behance.net/a', slug: 'boda', order: 1, active: true },
      { id: 'b', site_id: 's', name: 'Retrato', description: 'd', image_url: 'https://x/b.png', link: '', slug: 'retrato', order: 2, active: true },
    ],
  }
}

test('S2: sitio portfolio publica con el contrato 1.1: sin services/testimonials, con profession, link y showPrice', async () => {
  const m = make({ webVersion: '1.1', rows: portfolioRows() })
  const r = await publish(m)
  assert.equal(r.status, 'saved')
  const data = JSON.parse(m.state.lastContent)
  assert.equal(data.services, undefined)
  assert.equal(data.testimonials, undefined)
  assert.equal(data.profession, 'Fotógrafa')
  assert.equal(data.cv, undefined)
  assert.equal(data.hero.image, 'https://x/h.png')
  assert.equal(data.products[0].link, 'https://behance.net/a')
  assert.equal(data.products[1].link, undefined)
  assert.equal(data.productGridConfig.showPrice, false)
  assert.equal(VALIDATORS.portfolio.validateSite(data).ok, true)
  assert.equal(m.state.row.published_schema_version, '1.1')
})

test('S2: portfolio sin profesión se bloquea con el error ubicado y sin commit', async () => {
  const m = make({ webVersion: '1.1', rows: portfolioRows({ profession: '' }) })
  const r = await publish(m)
  assert.equal(r.status, 'errors')
  assert.ok(r.errors.some((e) => e.locations[0].field === 'Profesión'), JSON.stringify(r.errors))
  assert.ok(!m.state.calls.includes('writeData') && !m.state.calls.includes('saveVersion'))
})

test('S5: sitio sin template o con template nulo se comporta como landing', async () => {
  for (const template of [undefined, null]) {
    const rows = validRows()
    rows.config.template = template
    const m = make({ rows })
    assert.equal((await publish(m)).status, 'saved')
    assert.equal(JSON.parse(m.state.lastContent).services[0].title, 'Corte')
  }
})

test('S2: portfolio con la web en otra versión (2.3) bloquea con version_mismatch y restaura', async () => {
  const m = make({ webVersion: '2.3', rows: portfolioRows() })
  const r = await publish(m)
  assert.equal(r.status, 'version_mismatch')
  assert.match(r.message, /1\.1/)
  assert.ok(!m.state.calls.includes('writeData') && !m.state.calls.includes('saveVersion') && m.state.calls.includes('restore'))
})

test('S2: template desconocido no publica (unavailable) y restaura', async () => {
  const m = make({ webVersion: '1.1', rows: portfolioRows({ template: 'otro' }) })
  assert.equal((await publish(m)).status, 'unavailable')
  assert.ok(!m.state.calls.includes('writeData') && !m.state.calls.includes('saveVersion') && m.state.calls.includes('restore'))
})

test('S2: resolveContract elige por template: portfolio el suyo, ausente o nulo landing, desconocido lanza', () => {
  const { deps } = make()
  assert.equal(resolveContract(deps, 'portfolio'), deps.byTemplate.portfolio)
  assert.equal(resolveContract(deps, undefined), deps.byTemplate.landing)
  assert.equal(resolveContract(deps, null), deps.byTemplate.landing)
  for (const unknown of ['otro', 'toString']) assert.throws(() => resolveContract(deps, unknown), /Template sin contrato/)
})

test('S2: un portfolio válido no da errores con su contrato, y sí con el de landing', () => {
  const { deps } = make()
  const { data } = buildSiteData(portfolioRows())
  assert.deepEqual(resolveContract(deps, 'portfolio').validate(data).errors, [])
  assert.notEqual(deps.validate(data).errors.length, 0)
})

test('S2/S4: los avisos por sección de un portfolio usan su contrato y sus nombres', () => {
  const { deps } = make()
  const fields = (rows, section) => sectionIssues(deps, rows, section).map((e) => `${e.locations[0].field}${e.locations[0].item ? `:${e.locations[0].item}` : ''}`)
  for (const section of ['negocio', 'catalogo', 'imagenes', 'redes']) assert.deepEqual(fields(portfolioRows(), section), [])
  const rows = portfolioRows({ profession: '' })
  rows.products[0].link = 'no-url'
  assert.deepEqual(fields(rows, 'negocio'), ['Profesión'])
  assert.deepEqual(fields(rows, 'catalogo'), ['Enlace:Boda'])
})

test('S6: un fallo de publicación se registra en el servidor con su motivo, sin secretos, y el cliente recibe lo de siempre', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const lines = () => log.mock.calls.map((c) => c.arguments.join(' '))

  const read = make()
  read.deps.github.readSchemaVersion = async () => { throw new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } }) }
  assert.deepEqual(await publish(read), { status: 'unavailable', message: 'No se pudo publicar. Intentá de nuevo en unos minutos.' })
  assert.equal(lines()[0], '[publicar] site=s TypeError: fetch failed (ENOTFOUND)')

  const write = make({ failCommit: true })
  assert.deepEqual(await publish(write), { status: 'deploy_failed', message: MSG_SAVED_NOT_LIVE })
  assert.equal(lines()[1], '[entregar] site=s Error: 409')

  // `fetch` cita la URL (secreta) cuando no puede interpretarla.
  const hook = make({ unchanged: true })
  hook.deps.vercel.trigger = async (url) => { throw new TypeError(`Failed to parse URL from ${url}`) }
  await publish(hook)
  assert.equal(lines()[2], '[entregar] site=s TypeError: (mensaje omitido)')
  assert.ok(!lines().join('\n').includes('hook.example'))
})

test('S6: al confirmar se registra por qué no se pudo consultar o por qué falló el despliegue, sin secretos', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const lines = () => log.mock.calls.map((c) => c.arguments.join(' '))

  const m = make()
  await publish(m)
  m.state.vercelThrows = true
  assert.equal((await getPublishStatus('s', m.deps)).status, 'saved')
  assert.deepEqual(lines(), ['[confirmar] site=s Error: vercel'])

  m.state.vercelThrows = false
  m.state.now = T0 + 11 * MIN
  assert.equal((await getPublishStatus('s', m.deps)).status, 'deploy_failed')
  assert.equal(lines()[1], '[confirmar] site=s deploy_failed: venció el plazo, sin despliegue para ese commit, commit=abc123')

  const broken = make()
  await publish(broken)
  broken.state.deployment = { state: 'ERROR' }
  await getPublishStatus('s', broken.deps)
  assert.equal(lines()[2], '[confirmar] site=s deploy_failed: Vercel devolvió ERROR, commit=abc123')
})

// panel-multi-template S8: profesional = landing + especialidad, foto, formación/experiencia, turnos y páginas propias.
const professionalColumns = {
  profession: 'Kinesiología', hero_image_url: 'https://x/h.png', hero_image_alt: 'Retrato',
  about_education: [{ title: 'Licenciatura', place: '', period: '2010' }], about_experience: [{ title: 'Consultorio' }],
  calcom_url: 'https://cal.com/demo/consulta', pages: { services: true, about: false, contact: false },
}
const professionalRows = (config = {}) => {
  const base = validRows()
  return { ...base, config: { ...base.config, template: 'profesional', ...professionalColumns, ...config } }
}
const professionalData = (config) => buildSiteData(professionalRows(config)).data
const issues = (config, section) => sectionIssues(make().deps, professionalRows(config), section).map((e) => `${e.path}:${e.locations[0].field}`)

test('S8: sitio profesional publica un archivo válido para su contrato, con specialty y lo de la landing', async () => {
  const m = make({ webVersion: '1.1', rows: professionalRows() })
  assert.equal((await publish(m)).status, 'saved')
  const data = JSON.parse(m.state.lastContent)
  assert.equal(data.specialty, 'Kinesiología')
  assert.equal(data.services[0].title, 'Corte')
  for (const key of ['profession', 'cv']) assert.equal(data[key], undefined)
  assert.equal(data.hero.image, undefined)
  assert.equal(VALIDATORS.profesional.validateSite(data).ok, true)
})

test('S8: hero.photo solo si hay foto; sin texto alternativo el error cae en Imágenes', () => {
  assert.deepEqual(professionalData().hero.photo, { src: 'https://x/h.png', alt: 'Retrato' })
  assert.equal(professionalData({ hero_image_url: '' }).hero.photo, undefined)
  assert.deepEqual(issues({ hero_image_alt: null }, 'imagenes'), ['hero.photo.alt:Texto alternativo de la foto'])
})

test('S8: formación y experiencia salen sin campos vacíos; vacías no salen; sin título el error cae en Mi negocio', () => {
  assert.deepEqual(professionalData().about.education, [{ title: 'Licenciatura', period: '2010' }])
  assert.deepEqual(professionalData().about.experience, [{ title: 'Consultorio' }])
  const empty = professionalData({ about_education: [], about_experience: [] }).about
  assert.ok(!('education' in empty) && !('experience' in empty))
  assert.deepEqual(issues({ about_education: [{ title: '', place: 'UNJu' }], about_experience: [{}] }, 'negocio'), ['about.education[0].title:Formación', 'about.experience[0].title:Experiencia'])
})

test('S8: booking.calcomUrl solo si hay enlace; uno inválido se ubica', () => {
  assert.deepEqual(professionalData().booking, { calcomUrl: 'https://cal.com/demo/consulta' })
  assert.equal(professionalData({ calcom_url: '' }).booking, undefined)
  assert.deepEqual(issues({ calcom_url: 'https://otro.com/x' }, 'negocio'), ['booking.calcomUrl:Enlace de turnos (Cal.com)'])
})

test('S8: pages lleva solo lo activado; Sobre mí sin contenido se ubica', () => {
  assert.deepEqual(professionalData().pages, { services: true })
  assert.equal(professionalData({ pages: { services: false } }).pages, undefined)
  const noAbout = professionalRows({ about_title: '', about_body: '', about_education: [], about_experience: [], pages: { about: true } })
  assert.deepEqual(
    sectionIssues(make().deps, noAbout, 'negocio').map((e) => [e.path, e.locations.map((l) => `${l.section}:${l.field}`)]),
    [['pages.about', ['negocio:Páginas propias', 'negocio:Sobre mí']]]
  )
})

test('S8: sin las columnas nuevas (migración sin aplicar) igual arma un archivo válido', () => {
  const base = validRows()
  const { data } = buildSiteData({ ...base, config: { ...base.config, template: 'profesional', profession: 'Kinesiología' } })
  for (const key of ['booking', 'pages']) assert.equal(data[key], undefined)
  assert.equal(data.hero.photo, undefined)
  assert.equal(VALIDATORS.profesional.validateSite(data).ok, true)
})

test('S5: landing y portfolio arman lo mismo aunque las columnas de profesional estén cargadas', () => {
  // Sin las que portfolio también usa: cambiarlas sí cambia su archivo.
  const columns = Object.fromEntries(Object.entries(professionalColumns).filter(([k]) => k !== 'profession' && k !== 'hero_image_url'))
  for (const rows of [validRows(), portfolioRows()]) {
    assert.deepEqual(buildSiteData({ ...rows, config: { ...rows.config, ...columns } }), buildSiteData(rows))
  }
})

// S11: Publicar muestra solo el estado final, con hora de 24 h, y un token rechazado no invita a reintentar.
test('S11: el aviso del intento no queda contradiciendo al estado', () => {
  assert.equal(visibleResult({ status: 'saved' }, 'published'), null)
  assert.equal(visibleResult({ status: 'saved' }, 'deploy_failed'), null)
  assert.equal(visibleResult({ status: 'saved' }, 'saved'), null, 'la línea de estado ya lo dice')
  for (const status of ['published', 'deploy_failed']) {
    assert.equal(visibleResult({ status: 'busy', message: 'm' }, status), null)
    assert.equal(visibleResult({ status: 'deploy_failed', message: 'm' }, status), null)
  }
  const errors = { status: 'errors', errors: [] }
  assert.equal(visibleResult(errors, 'published'), errors)
})

test('S11: la hora de publicación va en 24 h', () => {
  const at = new Date(2026, 11, 22, 15, 5).toISOString()
  assert.match(formatPublishedAt(at), /15:05/)
  assert.doesNotMatch(formatPublishedAt(at), /[ap]\.\s?m\./i)
})

const answering = (status) => async () => new Response('cuerpo secreto', { status })

test('S11: un 401 o 403 de GitHub o Vercel se marca como problema de credenciales; otro fallo no', async () => {
  const name = (p) => p.then(() => 'sin error', (e) => e.name)
  for (const status of [401, 403]) {
    const gh = createGithub({ token: 't', fetch: answering(status) })
    assert.equal(await name(gh.readSchemaVersion('o/r', 'main')), 'MissingCredentials')
    assert.equal(await name(gh.writeData('o/r', 'main', '{}', 'm')), 'MissingCredentials')
    assert.equal(await name(createVercel({ token: 't', fetch: answering(status) }).latestDeployment('p', { sinceMs: 0, sha: null })), 'MissingCredentials')
    assert.equal(await name(triggerDeploy('https://hook.example/x', answering(status))), 'MissingCredentials')
  }
  assert.equal(await name(createGithub({ token: 't', fetch: answering(500) }).readSchemaVersion('o/r', 'main')), 'Error')
})

const denied = () => { const e = new Error('GitHub respondió 401'); e.name = 'MissingCredentials'; throw e }

test('S11: token rechazado antes o al entregar: «Avisá a la agencia», sin reintento', async () => {
  const read = make()
  read.deps.github.readSchemaVersion = async () => denied()
  const r = await publish(read)
  assert.match(r.message, /Avisá a la agencia/)
  assert.doesNotMatch(r.message, /Intentá/)

  const write = make()
  write.deps.github.writeData = async () => denied()
  assert.match((await publish(write)).message, /Avisá a la agencia/)
  const s = await getPublishStatus('s', write.deps)
  assert.equal(s.status, 'deploy_failed')
  assert.match(s.message, /Avisá a la agencia/)
  assert.equal(s.canRetry, false)

  const other = make({ failCommit: true })
  await publish(other)
  assert.equal((await getPublishStatus('s', other.deps)).canRetry, true, 'otro fallo se sigue pudiendo reintentar')
})

test('S11: Vercel rechaza la consulta: ya se envió, no se afirma que no se actualizó', async () => {
  const m = make()
  await publish(m)
  m.deps.vercel.latestDeployment = async () => denied()
  const s = await getPublishStatus('s', m.deps)
  assert.equal(s.status, 'deploy_failed')
  assert.match(s.message, /Avisá a la agencia/)
  assert.doesNotMatch(s.message, /no se actualizó|Intentá/)
  assert.equal(s.canRetry, false)
  assert.equal(m.state.row.status, 'saved', 'con el token arreglado se confirma solo')

  const hook = make({ unchanged: true })
  hook.deps.vercel.trigger = async () => denied()
  assert.doesNotMatch((await publish(hook)).message, /no se actualizó/)
  assert.equal((await getPublishStatus('s', hook.deps)).canRetry, false)
})

test('S11: un 403 por límite de peticiones de GitHub es pasajero, no un problema de credenciales', async () => {
  for (const headers of [{ 'x-ratelimit-remaining': '0' }, { 'retry-after': '60' }]) {
    const gh = createGithub({ token: 't', fetch: async () => new Response('', { status: 403, headers }) })
    await assert.rejects(gh.readSchemaVersion('o/r', 'main'), { name: 'Error' })
  }
})

// ── S13 · restaurante ──────────────────────────────────────────────────────

const dish = (id, category, order, over = {}) => ({ id, slug: id, name: `Plato ${id}`, category, order, active: true, price: 100, ...over })
const restaurantRows = (config = {}, rows = {}) => ({
  config: { ...validRows().config, template: 'restaurante', hero_cta_primary_href: '#menu', ...config },
  services: [], testimonials: [], gallery: [],
  products: [dish('a', 'Entradas', 1)],
  ...rows,
})
const built = (config, rows) => buildSiteData(restaurantRows(config, rows)).data
const valid = (data) => assert.deepEqual(restaurante.validateSite(data).errors, [])

test('S13: un restaurante publica con SU contrato, aunque falten las columnas nuevas', async () => {
  const m = make({ webVersion: restaurante.SCHEMA_VERSION })
  m.state.rows = restaurantRows()
  assert.equal((await publish(m)).status, 'saved')
  assert.equal(m.state.row.published_schema_version, restaurante.SCHEMA_VERSION)
})

test('S13: platos activos agrupados por categoría, en el orden del primer plato de cada una', () => {
  const data = built({}, { products: [dish('c', 'Postres', 3), dish('b', 'Entradas', 2), dish('a', 'Postres', 1), dish('z', 'Bebidas', 0, { active: false })] })
  assert.deepEqual(data.menu.categories.map((c) => [c.name, c.dishes.map((d) => d.id)]), [['Postres', ['a', 'c']], ['Entradas', ['b']]])
  valid(data)
})

test('S13: el plato lleva descripción, foto con texto alternativo y «Destacado»', () => {
  const data = built({}, { products: [dish('a', 'E', 1, { description: 'Rica', image_url: 'https://x/a.png', image_alt: 'Plato', featured: true }), dish('b', 'E', 2, { featured: false, image_alt: 'sin foto' })] })
  assert.deepEqual(data.menu.categories[0].dishes, [
    { id: 'a', name: 'Plato a', description: 'Rica', price: 100, image: { url: 'https://x/a.png', alt: 'Plato' }, featured: true },
    { id: 'b', name: 'Plato b', price: 100 },
  ])
  valid(data)
})

test('S13: menu lleva currency, buttonMode y ctaLabel; el precio se omite si no hay o si «mostrar precios» está apagado', () => {
  const data = built({ menu_button_mode: 'reservar', product_cta_label: 'Reservar', currency: 'USD' }, { products: [dish('a', 'E', 1, { price: null })] })
  assert.deepEqual([data.menu.currency, data.menu.buttonMode, data.menu.ctaLabel], ['USD', 'reservar', 'Reservar'])
  assert.ok(!('price' in data.menu.categories[0].dishes[0]))
  valid(data)
  assert.ok(!('price' in built({ show_prices: false }).menu.categories[0].dishes[0]))
})

test('S13: schedule trae solo los días cargados, con el nombre del día en el idioma del sitio', () => {
  const hours = { domingo: '12 a 17', lunes: 'Cerrado', martes: '' }
  assert.deepEqual(built({ hours }).schedule, [{ day: 'Lunes', hours: 'Cerrado' }, { day: 'Domingo', hours: '12 a 17' }])
  assert.deepEqual(built({ hours, language: 'en' }).schedule.map((r) => r.day), ['Monday', 'Sunday'])
  assert.deepEqual(built({ hours, language: 'pt' }).schedule.map((r) => r.day), ['Segunda-feira', 'Domingo'])
  assert.equal(built({ hours: {} }).schedule, undefined)
})

test('S13: location = dirección, mapa y «Cómo llegar»; foto principal y de Nosotros con texto alternativo', () => {
  const data = built({
    address: 'Calle 1', map_embed_url: 'https://maps.example/e', directions_url: 'https://maps.example/d',
    hero_image_url: 'https://x/h.png', hero_image_alt: 'Salón', about_image_url: 'https://x/n.png', about_image_alt: 'Cocina',
  })
  assert.deepEqual(data.location, { address: 'Calle 1', mapEmbedUrl: 'https://maps.example/e', directionsUrl: 'https://maps.example/d' })
  assert.deepEqual(data.hero.image, { url: 'https://x/h.png', alt: 'Salón' })
  assert.deepEqual(data.about.image, { url: 'https://x/n.png', alt: 'Cocina' })
  valid(data)
})

test('S13: gallery = fotos activas en orden, con su descripción como texto alternativo', () => {
  const photo = (id, order, active = true) => ({ id, image_url: `https://x/${id}.png`, caption: `Foto ${id}`, order, active })
  const data = built({}, { gallery: [photo('b', 2), photo('a', 1), photo('z', 0, false)] })
  assert.deepEqual(data.gallery, [{ url: 'https://x/a.png', alt: 'Foto a' }, { url: 'https://x/b.png', alt: 'Foto b' }])
  valid(data)
})

test('S13: plan y page solo con Negocio+', () => {
  const extra_page = { slug: 'historia', title: 'Historia', blocks: [{ title: 'T', text: 'x', image: { url: '', alt: '' } }] }
  for (const plan of [null, 'esencial', 'catalogo']) {
    const data = built({ plan, extra_page })
    assert.ok(!('plan' in data) && !('page' in data), String(plan))
  }
  const data = built({ plan: 'negocio', extra_page })
  assert.equal(data.plan, 'negocio')
  assert.deepEqual(data.page, { slug: 'historia', title: 'Historia', blocks: [{ title: 'T', text: 'x' }] })
  valid(data)
  assert.deepEqual(restaurante.validateSite(built({ plan: 'negocio', extra_page: null })).errors.map((e) => e.code), ['plan_requires_page'])
})

test('S13: no manda lo que el contrato de restaurante no admite', () => {
  const data = built(
    { about_stats: [{ value: '1', label: 'a' }], address: 'Calle 1', section_titles: { services: { title: 'S' }, contact: { title: 'C' } } },
    { services: validRows().services, testimonials: [{ id: 't', author_name: 'A', text: 'B', order: 1, active: true }] },
  )
  for (const k of ['services', 'testimonials', 'products', 'productGridConfig']) assert.ok(!(k in data), k)
  assert.ok(!('stats' in data.about) && !('address' in data.contact))
  assert.deepEqual(data.sections, { contact: { title: 'C' } })
  valid(data)
})

test('S13: un plato sin categoría no se descarta: error en Menú ligado a su producto', async () => {
  const m = make({ webVersion: restaurante.SCHEMA_VERSION })
  m.state.rows = restaurantRows({}, { products: [dish('a', 'E', 1), dish('b', null, 2)] })
  const r = await publish(m)
  assert.equal(r.status, 'errors')
  assert.deepEqual(r.errors.map((e) => e.locations), [[{ section: 'catalogo', field: 'Categoría', item: 'Plato b', source: { table: 'products', id: 'b' } }]])
})

test('S13: la galería se lee solo en restaurante; cada template lee sus tablas', () => {
  assert.deepEqual(tablesFor('restaurante'), ['products', 'gallery'])
  assert.deepEqual(tablesFor('portfolio'), ['products'])
  for (const t of ['landing', 'profesional', undefined]) assert.deepEqual(tablesFor(t), ['services', 'products', 'testimonials'])
})

// ── limites-por-plan T1 ────────────────────────────────────────────────────

const items = (n, over = {}) => Array.from({ length: n }, (_, i) => dish(`p${i}`, 'Entradas', i, { description: 'd', image_url: 'https://x/a.png', image_alt: 'a', ...over }))
const inactive = items(1, { id: 'off', slug: 'off', active: false })
const planRows = (template, plan, products) => {
  const rows = template === 'portfolio' ? portfolioRows() : template === 'restaurante' ? restaurantRows() : template === 'profesional' ? professionalRows() : validRows()
  return { ...rows, config: { ...rows.config, plan }, products }
}
const siteFor = (rows) => make({ webVersion: VALIDATORS[rows.config.template ?? 'landing'].SCHEMA_VERSION, rows })

test('límites S2: tope de productos activos por plan; los inactivos no cuentan y sin plan no hay tope', async () => {
  const cases = [['catalogo', items(20), 'saved'], ['catalogo', items(21), 'errors'], ['catalogo', [...items(20), ...inactive], 'saved'], ['negocio', items(50), 'saved'], ['negocio', items(51), 'errors'], ['esencial', items(1), 'errors'], ['esencial', inactive, 'saved'], [null, items(60), 'saved']]
  for (const [plan, products, status] of cases) {
    const r = await publish(siteFor(planRows('landing', plan, products)))
    assert.equal(r.status, status, `${plan} ${products.length}: ${JSON.stringify(r.errors)}`)
  }
})

test('límites S1: bloqueado no guarda versión, no escribe ni despliega y libera el bloqueo', async () => {
  const m = siteFor(planRows('landing', 'catalogo', items(21)))
  m.state.unchanged = true
  assert.equal((await publish(m)).status, 'errors')
  for (const call of ['saveVersion', 'writeData', 'trigger']) assert.ok(!m.state.calls.includes(call), call)
  assert.deepEqual(m.state.row.published_data, { anterior: true })
  assert.deepEqual([m.state.row.status, m.state.row.locked_at], ['published', null])
})

test('límites S3: el mensaje usa la palabra del template, en singular o plural, y enlaza al catálogo', async () => {
  const over = async (template, plan, n) => (await publish(siteFor(planRows(template, plan, items(n))))).errors.map((e) => [e.message, e.locations])
  const at = (field) => [{ section: 'catalogo', field }]
  assert.deepEqual(await over('landing', 'catalogo', 23), [['Tu plan Catálogo permite hasta 20 productos activos y tenés 23. Desactivá 3 o pedile a la agencia pasar de plan.', at('Lista de productos')]])
  assert.deepEqual(await over('restaurante', 'catalogo', 21), [['Tu plan Catálogo permite hasta 20 platos activos y tenés 21. Desactivá 1 o pedile a la agencia pasar de plan.', at('Lista de platos')]])
  assert.deepEqual(await over('portfolio', 'negocio', 51), [['Tu plan Negocio+ permite hasta 50 proyectos activos y tenés 51. Desactivá 1.', at('Lista de proyectos')]])
  assert.deepEqual(await over('profesional', 'esencial', 1), [['Tu plan Esencial no incluye productos y tenés 1 producto activo. Desactivalo o pedile a la agencia pasar de plan.', at('Lista de productos')]])
  assert.deepEqual(await over('landing', 'esencial', 3), [['Tu plan Esencial no incluye productos y tenés 3 productos activos. Desactivalos o pedile a la agencia pasar de plan.', at('Lista de productos')]])
})

test('límites S3: el tope sale junto con los errores del contrato, y los avisos de sección dan lo mismo', async () => {
  const rows = planRows('landing', 'catalogo', items(21))
  rows.config.business_name = ''
  const r = await publish(siteFor(rows))
  assert.deepEqual(r.errors.map((e) => e.code), ['required', 'plan_limit'])
  const { deps } = make()
  assert.deepEqual(sectionIssues(deps, rows, 'catalogo'), r.errors.filter((e) => e.code === 'plan_limit'))
  assert.deepEqual(sectionIssues(deps, rows, 'negocio'), r.errors.filter((e) => e.code === 'required'))
})

// Publica sin plan con un fallo de entrega y deja el sitio listo para reintentar.
async function failedDelivery(rows) {
  const m = siteFor(rows)
  m.state.failCommit = true
  assert.equal((await publish(m)).status, 'deploy_failed')
  m.state.failCommit = false
  m.state.calls.length = 0
  return m
}
const retryWith = (m, plan) => {
  m.state.rows = { ...m.state.rows, config: { ...m.state.rows.config, plan } }
  return retryDeploy('s', 'user-1', m.deps)
}
const assertNotSent = (m) => {
  for (const call of ['writeData', 'trigger']) assert.ok(!m.state.calls.includes(call), call)
  assert.deepEqual([m.state.row.status, m.state.row.locked_at], ['deploy_failed', null])
}

test('límites S6: el reintento no envía una versión que el plan actual no permite', async () => {
  const extra_page = { slug: 'historia', title: 'Historia', blocks: [{ title: 'T', text: 'x' }] }
  const negocio = planRows('restaurante', 'negocio', items(1))
  negocio.config.extra_page = extra_page
  for (const [rows, plan] of [[planRows('landing', 'negocio', items(21)), 'catalogo'], [planRows('restaurante', null, items(21)), 'catalogo'], [negocio, 'catalogo']]) {
    const m = await failedDelivery(rows)
    assert.deepEqual(await retryWith(m, plan), { status: 'not_configured', message: 'La última versión guardada incluye contenido que tu plan actual no permite. Publicá de nuevo.' })
    assertNotSent(m)
  }
})

test('límites S6/S7: el reintento sí envía lo que entra en el plan actual o no tiene plan', async () => {
  for (const [plan, n] of [['catalogo', 20], [null, 60]]) {
    const m = await failedDelivery(planRows('landing', null, items(n)))
    assert.equal((await retryWith(m, plan)).status, 'saved', String(plan))
  }
})

test('límites S6: una versión guardada con forma inesperada no cumple el plan y no deja el bloqueo tomado', async () => {
  for (const published of [{ menu: { categories: {} } }, { menu: { categories: [null] } }, { menu: { categories: [{ dishes: {} }] } }, { products: {} }, { products: 'x' }]) {
    const m = await failedDelivery(validRows())
    m.state.row.published_data = published
    assert.equal((await retryWith(m, 'catalogo')).status, 'not_configured', JSON.stringify(published))
    assertNotSent(m)
  }
})

test('límites S6: si no se puede leer el plan, el reintento no envía ni deja el bloqueo tomado', async () => {
  for (const loadRows of [async () => { throw new Error('db') }, async () => null]) {
    const m = await failedDelivery(validRows())
    m.deps.loadRows = loadRows
    assert.deepEqual(await retryDeploy('s', 'user-1', m.deps), { status: 'unavailable', message: 'No se pudo publicar. Intentá de nuevo en unos minutos.' })
    assertNotSent(m)
  }
})

test('límites S7: sin plan, los cuatro templates publican como hoy aunque pasen los topes', async () => {
  for (const template of ['landing', 'portfolio', 'profesional', 'restaurante']) {
    assert.equal((await publish(siteFor(planRows(template, null, items(60))))).status, 'saved', template)
  }
})

// ── seo-y-analitica T7 ─────────────────────────────────────────────────────

const TEMPLATE_NAMES = ['landing', 'portfolio', 'profesional', 'restaurante']
const ids = { ga4_id: 'G-ABC123', meta_pixel_id: '123456789' }
const published = (template, plan, columns) => {
  const rows = planRows(template, plan, items(1))
  return buildSiteData({ ...rows, config: { ...rows.config, ...columns } }).data
}

test('S10: analytics sale solo con Catálogo o Negocio+ y es válido para el contrato de cada template', () => {
  for (const template of TEMPLATE_NAMES) {
    for (const plan of ['catalogo', 'negocio']) {
      const data = published(template, plan, ids)
      assert.deepEqual(data.analytics, { ga4Id: 'G-ABC123', metaPixelId: '123456789' }, `${template} ${plan}`)
      assert.deepEqual(VALIDATORS[template].validateSite(data).errors.filter((e) => e.path.startsWith('analytics')), [])
    }
    for (const plan of ['esencial', null, undefined]) assert.ok(!('analytics' in published(template, plan, ids)), `${template} ${plan}`)
  }
  assert.deepEqual(published('landing', 'catalogo', { ga4_id: 'G-ABC123', meta_pixel_id: null }).analytics, { ga4Id: 'G-ABC123' })
})

test('S7: sin identificadores (o sin las columnas) los cuatro templates publican lo mismo que antes', () => {
  for (const template of TEMPLATE_NAMES) {
    const before = published(template, 'catalogo', {})
    assert.ok(!('analytics' in before), template)
    for (const none of [null, '']) assert.deepEqual(published(template, 'catalogo', { ga4_id: none, meta_pixel_id: none }), before, template)
  }
})

test('S11: un identificador con formato inválido se rechaza en los cuatro, con un aviso para la agencia y sin rutas', async () => {
  const notice = 'La analítica de tu web tiene un dato que no es válido. Avisá a la agencia: solo ella puede corregirlo.'
  const bad = [{ ga4_id: 'G-ABC123\n' }, { ga4_id: ' G-ABC123' }, { ga4_id: 'g-abc123' }, { meta_pixel_id: '12345\n' }, { meta_pixel_id: '12 345' }]
  for (const template of TEMPLATE_NAMES) {
    for (const columns of bad) {
      const rows = planRows(template, 'catalogo', items(1))
      Object.assign(rows.config, columns)
      const r = await publish(siteFor(rows))
      assert.equal(r.status, 'errors', `${template} ${JSON.stringify(columns)}`)
      const hits = r.errors.filter((e) => e.path.startsWith('analytics'))
      assert.deepEqual(hits.map((e) => [e.code, e.message, e.locations]), [['invalid_analytics_id', notice, []]])
    }
  }
  // Cualquier otro problema bajo `analytics` avisa igual.
  const [other] = locateErrors([{ path: 'analytics.otro', code: 'unknown_key', message: 'La clave "analytics.otro" no existe.' }], {}, {})
  assert.deepEqual([other.message, other.locations], [notice, []])
})

test('S10: el reintento no envía analytics si el plan actual no la permite, incluso sin plan', async () => {
  const rows = () => {
    const r = planRows('landing', 'catalogo', items(1))
    Object.assign(r.config, ids)
    return r
  }
  for (const plan of ['esencial', null]) {
    const m = await failedDelivery(rows())
    // Con Esencial sobran además los productos: se quitan para probar solo la analítica.
    delete m.state.row.published_data.products
    assert.equal((await retryWith(m, plan)).status, 'not_configured', String(plan))
    assertNotSent(m)
  }
  for (const plan of ['catalogo', 'negocio']) assert.equal((await retryWith(await failedDelivery(rows()), plan)).status, 'saved', plan)
})

test('S5: las columnas de restaurante no cambian lo que publican los otros tres templates', () => {
  const extra = { plan: 'negocio', about_image_url: 'https://x/n.png', about_image_alt: 'a', menu_button_mode: 'pedir', directions_url: 'https://x', extra_page: { slug: 'a' } }
  for (const template of ['landing', 'portfolio', 'profesional']) {
    const rows = { ...validRows(), products: [dish('a', 'E', 1)] }
    const before = buildSiteData({ ...rows, config: { ...rows.config, template } })
    const after = buildSiteData({ ...rows, config: { ...rows.config, template, ...extra }, products: [{ ...rows.products[0], image_alt: 'x', featured: true }], gallery: [{ id: 'g', image_url: 'https://x/g.png', active: true }] })
    assert.deepEqual(after, before, template)
  }
})

// ── mejora-diseno-panel T6 (S11): lo guardado frente a lo publicado ──────────

const pricedRows = () => ({ ...validRows(), products: [dish('a', 'Entradas', 1, { description: 'd', image_url: 'https://x/a.png' })] })
const publication = async (m) => (await getPublishStatus('s', m.deps)).publication
// Sitio publicado y confirmado por Vercel.
async function live() {
  const m = make({ rows: pricedRows() })
  assert.equal((await publish(m)).status, 'saved')
  m.state.deployment = { state: 'READY' }
  assert.equal((await getPublishStatus('s', m.deps)).status, 'published')
  return m
}

test('T6 S11: cambio un precio y guardo → sin publicar; datos que hoy no validan, también', async () => {
  const m = await live()
  m.state.rows.products[0].price = 200
  assert.equal(await publication(m), 'pending')
  m.state.rows.config.business_name = ''
  assert.equal(await publication(m), 'pending')
})

test('T6 S11: publico y termina → al día, aunque la base devuelva las claves en otro orden', async () => {
  const m = await live()
  m.state.row.published_data = Object.fromEntries(Object.entries(m.state.row.published_data).reverse())
  assert.equal(await publication(m), 'up_to_date')
})

test('T6 S11: vuelvo el precio al valor publicado y guardo → al día', async () => {
  const m = await live()
  m.state.rows.products[0].price = 200
  await publication(m)
  m.state.rows.products[0].price = 100
  assert.equal(await publication(m), 'up_to_date')
})

test('T6 S11: cambio solo un horario, que no se publica → sigue al día', async () => {
  const m = await live()
  m.state.rows.config.hours = { lunes: '9 a 18' }
  assert.equal(await publication(m), 'up_to_date')
})

test('T6 S11: web nunca publicada → sin publicar, con o sin fila de entrega', async () => {
  const m = make()
  m.state.row = { ...m.state.row, status: 'idle', published_data: null }
  assert.equal(await publication(m), 'pending')
  m.state.row = null
  assert.equal(await publication(m), 'pending')
})

test('T6 S11: una entrega fallida, en curso, sin confirmar o abandonada nunca dice «Al día»', async () => {
  const failed = make({ failCommit: true })
  await publish(failed)
  assert.equal(await publication(failed), 'failed')
  failed.state.failCommit = false
  await retryDeploy('s', 'user-1', failed.deps)
  assert.equal(await publication(failed), 'publishing', 'reintentada: enviada, sin confirmar')
  failed.state.rows.config.tagline = 'Otro'
  assert.equal(await publication(failed), 'pending', 'guardado después de enviar')

  const m = await live()
  m.state.row = { ...m.state.row, status: 'publishing', locked_at: new Date(T0 - 2 * MIN).toISOString() }
  assert.equal(await publication(m), 'publishing')
  m.state.rows.config.tagline = 'Guardado mientras publica'
  assert.equal(await publication(m), 'publishing')
  m.state.rows.config.tagline = 'Lema'
  m.state.row = { ...m.state.row, locked_at: new Date(T0 - 11 * MIN).toISOString() }
  assert.equal(await publication(m), 'pending')
})

test('T6 S11: si no se puede leer, comparar o confirmar, la respuesta es «desconocido»', async () => {
  const m = await live()
  for (const loadRows of [async () => { throw new Error('db') }, async () => null, async () => ({ config: {} })]) {
    m.deps.loadRows = loadRows
    assert.equal(await publication(m), 'unknown')
  }
  const rejected = make()
  await publish(rejected)
  rejected.deps.vercel.latestDeployment = async () => denied()
  assert.equal(await publication(rejected), 'unknown')
})

test('T6 S17: publicar, reintentar y consultar el estado se comportan como hoy', async () => {
  const m = make({ failCommit: true })
  assert.deepEqual(await publish(m), { status: 'deploy_failed', message: MSG_SAVED_NOT_LIVE })
  m.state.failCommit = false
  assert.deepEqual(await retryDeploy('s', 'user-1', m.deps), { status: 'saved' })
  m.state.deployment = { state: 'READY' }
  m.state.calls.length = 0
  const asBefore = async () => { const s = await getPublishStatus('s', m.deps); delete s.publication; return s }
  const first = await asBefore()
  assert.deepEqual(first, { status: 'published', message: null, publishedAt: new Date(T0).toISOString(), canRetry: false })
  assert.deepEqual(await asBefore(), first)
  // Solo se suman lecturas: la única escritura y la única consulta externa son las de la confirmación.
  assert.deepEqual(m.state.calls.filter((c) => c !== 'getRow' && c !== 'loadRows'), ['latestDeployment', 'update'])
})

// `update` que falla las primeras `n` veces (la base no responde).
const failingUpdates = (m, n) => {
  const { update } = m.deps
  m.deps.update = async (...args) => { if (n-- > 0) throw new Error('db'); return update(...args) }
}

test('T6 S11: si la entrega se rompe con la versión ya guardada, queda fallida y nunca «Al día»', async () => {
  for (const [over, failures] of [[{ failCommit: true }, 1], [{}, 2]]) {
    const m = make(over)
    failingUpdates(m, failures)
    assert.equal((await publish(m)).status, 'unavailable')
    assert.deepEqual([m.state.row.status, m.state.row.locked_at], ['deploy_failed', null])
    assert.equal(await publication(m), 'failed')
  }
})

test('T6 S11: confirmar no pisa la fila que otra publicación tomó entre la lectura y la escritura', async () => {
  for (const taken of [{ status: 'publishing', locked_at: new Date(T0).toISOString() }, { last_commit_sha: 'otro' }]) {
    const m = make()
    await publish(m)
    m.state.deployment = { state: 'READY' }
    m.deps.getRow = async () => { const read = { ...m.state.row }; Object.assign(m.state.row, taken); return read }
    await getPublishStatus('s', m.deps)
    assert.equal(m.state.row.status, taken.status ?? 'saved')
  }
})

test('enlace a la web: solo con la entrega confirmada se consulta Vercel; sin publicar o si falla, null', async () => {
  const m = make()
  let asked = 0
  m.deps.vercel.productionUrl = async () => { asked++; return 'https://web.example' }
  m.state.row.status = 'saved'
  assert.equal(await getPublicUrl('s', m.deps), null)
  assert.equal(asked, 0)
  m.state.row.status = 'published'
  assert.equal(await getPublicUrl('s', m.deps), 'https://web.example')
  m.deps.vercel.productionUrl = async () => { throw new Error('vercel') }
  assert.equal(await getPublicUrl('s', m.deps), null)
})
