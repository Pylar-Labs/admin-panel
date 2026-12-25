// alta-automatica S1-S8: creación de la web de un cliente con los adaptadores reales y un `fetch` falso
// (sin red, sin base ni credenciales). La rama de los templates es `master`, como en los reales.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGithub } from '../../src/lib/publish/github.ts'
import { createVercel, triggerDeploy } from '../../src/lib/publish/vercel.ts'
import * as web from '../../src/lib/clients/web.ts'
import * as onboarding from '../../src/lib/clients/onboarding.ts'

const { createWeb, webName } = web
const ID = 'abcd1234-0000-0000-0000-000000000000'
const NAME = 'web-cafe-nunez-abcd1234'
const REPO = `Pylar-Labs/${NAME}`
const HOOK = 'https://api.vercel.com/v1/integrations/deploy/prj_1/SECRETO'
const TOKEN = 'TOKEN-SECRETO'
const DEPLOY = 'POST /v1/integrations/deploy/prj_1/SECRETO'
const HOOKS = 'POST /v2/projects/prj_1/deploy-hooks'

// Los registros del servidor se capturan en todos los tests (y no ensucian la salida).
const logged = []
console.error = (...args) => logged.push(args.join(' '))

// GitHub y Vercel falsos con estado. `fail`: { 'MÉTODO /ruta': status }.
function world({ isPrivate = false, business = 'Café Núñez', row = {}, fail = {}, slow = 0, template = 'landing' } = {}) {
  const w = {
    fail, slow, business, gone: false, calls: [], ensured: false,
    repos: new Map([['Pylar-Labs/template-landing', { is_template: true }]]),
    projects: new Map(),
    deployments: 0,
    row: { github_repo: null, github_branch: 'main', vercel_project_id: null, deploy_hook: null, ...row },
  }
  const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status })
  const fetch = async (url, init = {}) => {
    const { pathname: path, hostname, searchParams } = new URL(url)
    const method = init.method ?? 'GET'
    const body = init.body ? JSON.parse(init.body) : undefined
    w.calls.push({ method, path, body, hostname, teamId: searchParams.get('teamId') })
    w.onCall?.(method, path)
    const failing = w.fail[`${method} ${path}`]
    if (failing) return reply(failing, { error: { message: `detalle interno ${TOKEN}` } })
    let m
    if (String(url) === HOOK) { w.deployments++; return reply(201, {}) }
    if ((m = path.match(/^\/repos\/([^/]+\/[^/]+)\/generate$/))) {
      const full = `${body.owner}/${body.name}`
      if (w.repos.has(full)) return reply(422, {})
      w.repos.set(full, { template_repository: { full_name: m[1] }, private: body.private })
      return reply(201, {})
    }
    if ((m = path.match(/^\/repos\/([^/]+\/[^/]+)\/commits\/(.+)$/))) {
      if (w.slow-- > 0) return reply(409, {})
      return m[2] === (w.repos.get(m[1])?.default_branch ?? 'master') ? reply(200, 'sha') : reply(422, {})
    }
    if ((m = path.match(/^\/repos\/([^/]+\/[^/]+)$/))) {
      const r = w.repos.get(m[1])
      return r ? reply(200, { full_name: m[1], default_branch: 'master', is_template: false, private: false, ...r }) : reply(404, {})
    }
    if (path === '/v11/projects') {
      if (w.projects.has(body.name)) return reply(409, {})
      const [org, repo] = body.gitRepository.repo.split('/')
      const p = { id: 'prj_1', name: body.name, link: { type: 'github', org, repo, productionBranch: 'master', deployHooks: [] } }
      w.projects.set(body.name, p)
      return reply(200, p)
    }
    if ((m = path.match(/^\/v9\/projects\/(.+)$/))) {
      const p = [...w.projects.values()].find((x) => x.name === m[1] || x.id === m[1])
      return p ? reply(200, p) : reply(404, {})
    }
    if (/\/deploy-hooks$/.test(path)) {
      const p = [...w.projects.values()][0]
      p.link.deployHooks.push({ id: 'h1', name: body.name, ref: body.ref, url: HOOK })
      return reply(200, p)
    }
    if (path === '/v6/deployments') return reply(200, { deployments: w.deployments ? [{ created: 1 }] : [] })
    throw new Error(`llamada inesperada a ${method} ${path}`)
  }
  w.deps = {
    org: 'Pylar-Labs',
    isPrivate,
    sleep: async () => {},
    loadSite: async () => (w.gone ? null : { businessName: w.business, template }),
    ensureRow: async () => { w.ensured = true },
    // Sin `ensureRow` no hay fila que leer ni actualizar.
    getRow: async () => (w.ensured && !w.gone ? { ...w.row } : null),
    // Como el real: solo escribe si la columna principal sigue vacía.
    save: async (_id, patch) => { if (w.row[Object.keys(patch)[0]] === null) Object.assign(w.row, patch) },
    // Como el real: solo pisa el valor por defecto de la columna.
    saveBranch: async (_id, branch) => { if (w.row.github_branch === 'main') w.row.github_branch = branch },
    github: createGithub({ token: TOKEN, fetch }),
    vercel: { ...createVercel({ token: TOKEN, teamId: 'team_1', fetch }), trigger: (hook) => triggerDeploy(hook, fetch) },
  }
  w.run = () => createWeb(w.deps, ID)
  w.count = (method, re) => w.calls.filter((c) => c.method === method && re.test(c.path)).length
  return w
}
const generated = (w) => w.count('POST', /\/generate$/)
const projectsMade = (w) => w.count('POST', /^\/v11\/projects$/)
const noSecrets = (value) => assert.doesNotMatch(JSON.stringify(value), /SECRETO|detalle interno/)
const projectBody = (w) => w.calls.find((c) => c.path === '/v11/projects').body

test('camino completo: repo desde el template, proyecto astro, enlace, primer despliegue y datos guardados', async () => {
  const w = world()
  const r = await w.run()
  assert.deepEqual(r, { status: 'ready', repo: REPO, projectId: 'prj_1', hasHook: true, warning: null })
  assert.deepEqual(w.row, { github_repo: REPO, github_branch: 'master', vercel_project_id: 'prj_1', deploy_hook: HOOK })
  assert.deepEqual(w.calls.find((c) => /generate$/.test(c.path)).body, { owner: 'Pylar-Labs', name: NAME, private: false, include_all_branches: false })
  assert.deepEqual(projectBody(w), { name: NAME, framework: 'astro', gitRepository: { type: 'github', repo: REPO } })
  assert.equal(w.deployments, 1)
  assert.ok(w.calls.filter((c) => c.hostname === 'api.vercel.com' && !c.path.includes('/integrations/')).every((c) => c.teamId === 'team_1'))
  noSecrets(r)
  // Repetirlo no crea nada más.
  await w.run()
  assert.deepEqual([generated(w), projectsMade(w), w.count('POST', /deploy-hooks$/), w.deployments], [1, 1, 1, 1])
})

test('nombres: acentos, emojis, vacío y largo', () => {
  assert.equal(webName('  Café Núñez & Hijos ', ID), 'web-cafe-nunez-hijos-abcd1234')
  assert.equal(webName('Pizza 🍕 Sol', ID), 'web-pizza-sol-abcd1234')
  assert.equal(webName('🍕🍕', ID), 'web-abcd1234')
  assert.equal(webName('', ID), 'web-abcd1234')
  assert.equal(webName(`${'a'.repeat(49)} bbbb`, ID), `web-${'a'.repeat(49)}-abcd1234`)
})

test('nombre reservado antes de generar: el reintento lo usa aunque cambie el nombre del negocio', async () => {
  const w = world({ fail: { 'POST /repos/Pylar-Labs/template-landing/generate': 500 } })
  assert.equal((await w.run()).status, 'failed')
  assert.equal(w.row.github_repo, REPO)
  w.fail = {}
  w.business = 'Otro Nombre'
  assert.equal((await w.run()).status, 'ready')
  assert.deepEqual([...w.repos.keys()], ['Pylar-Labs/template-landing', REPO])
  assert.equal(projectBody(w).name, NAME)
})

test('repo guardado que no existe: solo se genera si es de la organización y de este sitio', async () => {
  for (const github_repo of ['otro/web-x-abcd1234', 'Pylar-Labs/web-x-ffffffff']) {
    const w = world({ row: { github_repo } })
    const r = await w.run()
    assert.match(r.message, /no existe o el acceso no lo ve/, github_repo)
    assert.deepEqual([generated(w), projectsMade(w)], [0, 0])
  }
})

test('la rama es la real del repositorio; una rama que no existe no traba el reintento', async () => {
  const w = world({ row: { github_repo: REPO } })
  w.repos.set(REPO, { template_repository: { full_name: 'Pylar-Labs/template-landing' }, default_branch: 'trunk' })
  assert.equal((await w.run()).status, 'ready')
  assert.equal(w.row.github_branch, 'trunk')
  // Cargado a mano con una rama que no está: GitHub responde 422.
  const manual = world({ row: { github_repo: 'o/propio', github_branch: 'prod' } })
  manual.repos.set('o/propio', {})
  assert.match((await manual.run()).message, /No se encontró la rama «prod»/)
  assert.equal(projectsMade(manual), 0)
})

test('enlace cargado sin proyecto: no se crea nada ni se dispara', async () => {
  for (const github_repo of [null, 'o/propio']) {
    const w = world({ row: { github_repo, deploy_hook: HOOK } })
    const r = await w.run()
    assert.equal(r.status, 'failed')
    assert.match(r.message, /cargados a mano e incompletos.*--project/)
    assert.doesNotMatch(r.message, /quitá/)
    assert.deepEqual([w.calls.length, w.deployments], [0, 0])
    noSecrets(r)
  }
})

test('la lista expone si hay enlace, nunca la URL', async () => {
  const info = onboarding.deployInfo({ github_repo: 'o/r', vercel_project_id: 'p', deploy_hook: HOOK })
  assert.deepEqual(info, { repo: 'o/r', projectId: 'p', hasHook: true })
  assert.equal(onboarding.deployInfo(null).hasHook, false)
  const admin = {
    from: () => ({ select: () => ({ order: async () => ({ data: [{ site_id: ID }], error: null }) }) }),
    auth: { admin: { listUsers: async () => ({ data: { users: [] }, error: null }) } },
  }
  const [row] = await onboarding.listClients(admin, { all: async () => new Map([[ID, info]]) })
  assert.equal(row.hasHook, true)
  noSecrets(row)
})

test('el reintento completa el enlace y el primer despliegue; el aviso dice la causa', async () => {
  const w = world({ fail: { [HOOKS]: 403 } })
  const denied = await w.run()
  assert.equal(denied.status, 'ready')
  assert.match(denied.warning, /Vercel no dio permiso/)
  assert.equal(denied.hasHook, false)
  w.fail = {}
  assert.equal((await w.run()).warning, null)
  assert.deepEqual([w.row.deploy_hook, w.deployments], [HOOK, 1])

  assert.match((await world({ fail: { [HOOKS]: 500 } }).run()).warning, /no se pudo guardar o comprobar/)
  const unsaved = world()
  const save = unsaved.deps.save
  unsaved.deps.save = async (id, patch) => { if ('deploy_hook' in patch) throw new Error('base caída'); return save(id, patch) }
  const r = await unsaved.run()
  assert.equal(r.status, 'ready')
  assert.match(r.warning, /no se pudo guardar o comprobar/)
  const noDeploy = await world({ fail: { [DEPLOY]: 500 } }).run()
  assert.match(noDeploy.warning, /primer despliegue/)
  noSecrets([denied, r, noDeploy])
})

test('solo se reutiliza el enlace propio (mismo nombre y rama)', async () => {
  const w = world({ row: { github_repo: 'o/propio', github_branch: 'master', vercel_project_id: 'prj_1' } })
  const hooks = [{ name: 'ajeno', ref: 'master', url: `${HOOK}-ajeno` }, { name: 'panel', ref: 'otra', url: `${HOOK}-otra` }]
  w.projects.set('p', { id: 'prj_1', name: 'p', link: { type: 'github', org: 'o', repo: 'propio', deployHooks: hooks } })
  assert.equal((await w.run()).status, 'ready')
  assert.equal(w.row.deploy_hook, HOOK)
})

test('un enlace que no es de la API de Vercel no se llama', async () => {
  const w = world({ row: { github_repo: 'o/r', vercel_project_id: 'prj_1', deploy_hook: 'https://ejemplo.test/x' } })
  assert.match((await w.run()).warning, /primer despliegue/)
  assert.ok(w.calls.every((c) => c.hostname === 'api.vercel.com'))
})

test('SITE_REPOS_PRIVATE: público solo sin valor o con false', () => {
  for (const v of [undefined, '', '  ', 'false', ' FALSE ']) assert.equal(web.wantsPrivateRepos(v), false, String(v))
  for (const v of ['true', ' True ', '1', 'yes', 'flase']) assert.equal(web.wantsPrivateRepos(v), true, v)
})

test('privado pedido: se genera privado y un repo público existente no se conecta', async () => {
  const w = world({ isPrivate: true })
  await w.run()
  assert.equal(w.calls.find((c) => /generate$/.test(c.path)).body.private, true)
  const adopted = world({ isPrivate: true })
  adopted.repos.set(REPO, { template_repository: { full_name: 'Pylar-Labs/template-landing' } })
  assert.match((await adopted.run()).message, /es público y el servidor pide repositorios privados/)
  assert.deepEqual([projectsMade(adopted), adopted.row.github_repo], [0, null])
})

test('privado pedido con proyecto ya cargado: también se comprueba', async () => {
  const row = { github_repo: 'o/propio', vercel_project_id: 'prj_1', deploy_hook: HOOK }
  const open = world({ isPrivate: true, row })
  open.repos.set('o/propio', {})
  assert.match((await open.run()).message, /es público y el servidor pide repositorios privados/)
  assert.equal(open.deployments, 0)
  const closed = world({ isPrivate: true, row })
  closed.repos.set('o/propio', { private: true })
  assert.equal((await closed.run()).status, 'ready')
})

test('cliente borrado a mitad: lo dice y nombra lo que quedó para borrar a mano', async () => {
  const w = world()
  w.onCall = (method, path) => { if (path === '/v6/deployments') w.gone = true }
  const r = await w.run()
  assert.equal(r.status, 'not_found')
  assert.match(r.message, /se eliminó mientras se creaba la web/)
  assert.match(r.message, new RegExp(`repositorio ${REPO}.*proyecto de Vercel «${NAME}»`))
  const early = world()
  early.onCall = (method, path) => { if (path === '/v11/projects') early.gone = true }
  assert.match((await early.run()).message, /repositorio Pylar-Labs\//)
  const before = world()
  before.gone = true
  assert.deepEqual(await before.run(), { status: 'not_found', message: 'Ese cliente ya no existe.' })
})

test('cada fallo se registra con paso, sitio y código HTTP, sin token, enlace ni cuerpo', async () => {
  for (const [options, step, code] of [
    [{ fail: { 'POST /repos/Pylar-Labs/template-landing/generate': 403 } }, 'web:github', /403/],
    [{ fail: { 'POST /v11/projects': 422 } }, 'web:vercel', /422/],
    [{ fail: { [HOOKS]: 403 } }, 'web:enlace', /403/],
    [{ fail: { [DEPLOY]: 500 } }, 'web:despliegue', /500/],
    [{ row: { deploy_hook: HOOK } }, 'web:datos', /incompletos/],
  ]) {
    logged.length = 0
    await world(options).run()
    assert.equal(logged.length, 1, step)
    assert.ok(logged[0].startsWith(`[${step}] site=${ID} `), logged[0])
    assert.match(logged[0], code)
    noSecrets(logged)
    assert.doesNotMatch(logged[0], /https:/)
  }
})

test('fallo en cada paso: mensaje claro y, al reintentar, continúa sin duplicar', async () => {
  const steps = [
    'POST /repos/Pylar-Labs/template-landing/generate',
    `GET /repos/${REPO}/commits/master`,
    'POST /v11/projects',
  ]
  for (const step of steps) {
    const w = world({ fail: { [step]: 500 } })
    const r = await w.run()
    assert.equal(r.status, 'failed', step)
    noSecrets(r)
    w.fail = {}
    assert.equal((await w.run()).status, 'ready', step)
    assert.equal(w.repos.size, 2, step)
    assert.equal(w.projects.size, 1, step)
  }
})

test('fallo al guardar: no sigue al paso siguiente y el reintento adopta lo creado', async () => {
  for (const column of ['github_repo', 'vercel_project_id']) {
    const w = world()
    const save = w.deps.save
    w.deps.save = async (id, patch) => { if (column in patch) throw new Error('base caída'); return save(id, patch) }
    assert.equal((await w.run()).status, 'failed', column)
    if (column === 'github_repo') assert.deepEqual([generated(w), projectsMade(w)], [0, 0])
    w.deps.save = save
    assert.equal((await w.run()).status, 'ready', column)
    assert.deepEqual([w.repos.size, w.projects.size, w.count('POST', /deploy-hooks$/)], [2, 1, 1], column)
  }
})

test('dos llamadas a la vez: un solo repositorio y un solo proyecto', async () => {
  const w = world()
  const results = await Promise.all([w.run(), w.run()])
  assert.deepEqual(results.map((r) => r.status), ['ready', 'ready'])
  assert.deepEqual([w.repos.size, w.projects.size], [2, 1])
})

test('repositorio que tarda: reintenta; si no llega, «reintentar»', async () => {
  assert.equal((await world({ slow: 2 }).run()).status, 'ready')
  const w = world({ slow: 99 })
  assert.deepEqual(await w.run(), { status: 'retry', message: 'El repositorio todavía se está preparando. Reintentá en un minuto.' })
  assert.equal(projectsMade(w), 0)
})

test('repositorio existente de otro template: no se toca', async () => {
  const w = world()
  w.repos.set(REPO, { template_repository: { full_name: 'Pylar-Labs/template-portfolio' } })
  const r = await w.run()
  assert.match(r.message, /no salió de este template/)
  assert.deepEqual([generated(w), projectsMade(w), w.row.github_repo], [0, 0, null])
})

test('proyecto existente conectado a otro repositorio: no se toca', async () => {
  const w = world()
  w.projects.set(NAME, { id: 'prj_x', name: NAME, link: { type: 'github', org: 'Pylar-Labs', repo: 'otro' } })
  const r = await w.run()
  assert.match(r.message, /conectado a otra cosa/)
  assert.equal(w.row.vercel_project_id, null)
})

test('template sin marcar como plantilla o inexistente', async () => {
  const w = world()
  w.repos.set('Pylar-Labs/template-landing', { is_template: false })
  assert.match((await w.run()).message, /template-landing no está marcado como plantilla/)
  assert.equal(generated(w), 0)
  assert.match((await world({ template: 'portfolio' }).run()).message, /No se encontró template-portfolio/)
})

test('datos ya cargados: se conservan y solo se completa lo que falta', async () => {
  const full = { github_repo: 'o/propio', github_branch: 'prod', vercel_project_id: 'prj_1', deploy_hook: HOOK }
  const w = world({ row: full })
  w.deployments = 1
  assert.equal((await w.run()).status, 'ready')
  assert.deepEqual(w.row, full)
  assert.deepEqual(w.calls.map((c) => c.path), ['/v6/deployments'])

  const repoOnly = world({ row: { github_repo: 'o/propio' } })
  repoOnly.repos.set('o/propio', { default_branch: 'main' })
  assert.equal((await repoOnly.run()).status, 'ready')
  assert.deepEqual([repoOnly.row.github_repo, repoOnly.row.github_branch, generated(repoOnly)], ['o/propio', 'main', 0])
  // El proyecto se llama por el negocio, no por el repositorio cargado.
  assert.deepEqual([projectBody(repoOnly).name, projectBody(repoOnly).gitRepository.repo], [NAME, 'o/propio'])

  const projectOnly = world({ row: { vercel_project_id: 'prj_9' } })
  projectOnly.projects.set('viejo', { id: 'prj_9', name: 'viejo', link: { type: 'github', org: 'o', repo: 'viejo', productionBranch: 'prod', deployHooks: [] } })
  assert.equal((await projectOnly.run()).status, 'ready')
  assert.deepEqual([projectOnly.row.github_repo, projectOnly.row.github_branch, projectOnly.row.vercel_project_id, generated(projectOnly), projectsMade(projectOnly)], ['o/viejo', 'prod', 'prj_9', 0, 0])
})

test('401/403/404/422 de GitHub y Vercel: su mensaje, sin detalles internos', async () => {
  const cases = [
    ['POST /repos/Pylar-Labs/template-landing/generate', [401, 403], /GitHub no dio permiso/],
    ['POST /repos/Pylar-Labs/template-landing/generate', [404, 422], /GitHub no pudo crear el repositorio/],
    ['POST /v11/projects', [401, 403], /Vercel no dio permiso/],
    ['POST /v11/projects', [404, 422], /Vercel no pudo crear el proyecto/],
  ]
  for (const [step, statuses, expected] of cases) {
    for (const status of statuses) {
      const r = await world({ fail: { [step]: status } }).run()
      assert.equal(r.status, 'failed')
      assert.match(r.message, expected, `${step} ${status}`)
      noSecrets(r)
    }
  }
})

test('sitio inválido o inexistente: no llama a ningún servicio', async () => {
  const w = world()
  for (const id of [{ siteId: ID }, '../x', '']) assert.equal((await createWeb(w.deps, id)).status, 'invalid')
  w.gone = true
  assert.equal((await w.run()).status, 'not_found')
  assert.equal(w.calls.length, 0)
})
