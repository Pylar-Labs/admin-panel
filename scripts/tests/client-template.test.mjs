// S1 (panel-multi-template): validación pura del template elegido en el alta.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseTemplate, parsePlan, parseAnalytics, plansFor, TEMPLATE_LABEL } from '../../src/lib/clients/template.ts'
import { setAnalytics } from '../../src/lib/clients/analytics.ts'
import { listClients } from '../../src/lib/clients/onboarding.ts'
import { changePlan } from '../../src/lib/clients/plan.ts'

test('S1: sin template → landing; landing y portfolio se aceptan', () => {
  assert.equal(parseTemplate(undefined), 'landing')
  assert.equal(parseTemplate('landing'), 'landing')
  assert.equal(parseTemplate('portfolio'), 'portfolio')
})

test('S7: profesional se ofrece en el alta', () => {
  assert.equal(parseTemplate('profesional'), 'profesional')
  assert.equal(TEMPLATE_LABEL.profesional, 'Profesional')
})

test('S12: restaurante se ofrece en el alta', () => {
  assert.equal(parseTemplate('restaurante'), 'restaurante')
  assert.equal(TEMPLATE_LABEL.restaurante, 'Restaurante')
})

test('S12: el plan de un restaurante es Catálogo por defecto o Negocio+; otro valor se rechaza', () => {
  assert.equal(parsePlan('restaurante', undefined), 'catalogo')
  assert.equal(parsePlan('restaurante', 'negocio'), 'negocio')
  for (const bad of ['esencial', 'Negocio', 'x', 5]) assert.equal(parsePlan('restaurante', bad), null)
})

test('límites S5: cada template ofrece sus planes; sin valor solo restaurante queda en Catálogo', () => {
  for (const t of ['landing', 'profesional']) assert.deepEqual(plansFor(t), ['esencial', 'catalogo', 'negocio'])
  for (const t of ['restaurante', 'portfolio']) assert.deepEqual(plansFor(t), ['catalogo', 'negocio'])
  for (const t of ['landing', 'portfolio', 'profesional']) {
    assert.equal(parsePlan(t, 'negocio'), 'negocio')
    for (const none of [undefined, null, '']) assert.equal(parsePlan(t, none), undefined)
    for (const bad of ['Negocio', 'x', 5, {}]) assert.equal(parsePlan(t, bad), null)
  }
  assert.equal(parsePlan('landing', 'esencial'), 'esencial')
  assert.equal(parsePlan('portfolio', 'esencial'), null)
})

// Base falsa: una sola tabla `site_config` y lo que se escribió en ella.
function fakeAdmin(rows, { readError, writeError, throws, gone } = {}) {
  const writes = []
  const boom = { message: 'detalle interno de la base' }
  const from = (table) => {
    assert.equal(table, 'site_config')
    return {
      select: () => ({
        eq: (column, id) => ({
          maybeSingle: async () => {
            if (throws) throw new Error(boom.message)
            return readError ? { data: null, error: boom } : { data: rows.find((r) => r[column] === id) ?? null, error: null }
          },
        }),
        order: async () => ({ data: rows, error: null }),
      }),
      update: (values) => ({
        eq: (column, id) => ({
          select: async () => {
            writes.push({ values, column, id })
            if (writeError) return { data: null, error: boom }
            return { data: gone ? [] : rows.filter((r) => r[column] === id), error: null }
          },
        }),
      }),
    }
  }
  return { writes, from, auth: { admin: { listUsers: async () => ({ data: { users: [] }, error: null }) } } }
}
const site = (template, plan = null) => ({ site_id: 'sitio-1', template, plan, business_name: 'N' })

test('límites S5: el cambio valida el plan contra el template guardado y solo escribe `plan` de ese sitio', async () => {
  for (const [template, plan] of [['landing', 'esencial'], [null, 'esencial'], ['profesional', 'negocio'], ['restaurante', 'catalogo'], ['portfolio', 'negocio']]) {
    const admin = fakeAdmin([site(template)])
    assert.deepEqual(await changePlan(admin, 'sitio-1', plan), { status: 'changed', plan })
    assert.deepEqual(admin.writes, [{ values: { plan }, column: 'site_id', id: 'sitio-1' }])
  }
})

test('límites S5: plan o template no admitidos no escriben nada', async () => {
  const cases = [['restaurante', 'esencial'], ['portfolio', 'esencial'], ['otro', 'catalogo'], ...[undefined, null, '', 'Negocio', 5, {}].map((p) => ['landing', p])]
  for (const [template, plan] of cases) {
    const admin = fakeAdmin([site(template, 'catalogo')])
    assert.deepEqual(await changePlan(admin, 'sitio-1', plan), { status: 'invalid', message: 'El plan elegido no es válido para el template de este cliente.' })
    assert.deepEqual(admin.writes, [])
  }
})

test('límites S5: id mal formado, sitio inexistente o cero filas actualizadas es un error', async () => {
  for (const id of ['', '..', 'a/b', 'a%', undefined, 5, {}]) {
    const admin = fakeAdmin([site('landing')])
    assert.deepEqual(await changePlan(admin, id, 'negocio'), { status: 'invalid', message: 'El cliente indicado no es válido.' })
    assert.deepEqual(admin.writes, [])
  }
  const gone = { status: 'not_found', message: 'Ese cliente ya no existe.' }
  assert.deepEqual(await changePlan(fakeAdmin([]), 'sitio-1', 'negocio'), gone)
  assert.deepEqual(await changePlan(fakeAdmin([site('landing')], { gone: true }), 'sitio-1', 'negocio'), gone)
})

test('límites S5: un error de la base no es un éxito ni muestra detalles internos', async () => {
  for (const fault of [{ readError: true }, { writeError: true }, { throws: true }]) {
    assert.deepEqual(await changePlan(fakeAdmin([site('landing')], fault), 'sitio-1', 'negocio'), { status: 'failed', message: 'No se pudo cambiar el plan. Intentá de nuevo.' })
  }
})

test('límites S5: la lista trae el plan guardado en todos los templates, o ninguno', async () => {
  const rows = ['landing', 'portfolio', 'profesional', 'restaurante'].flatMap((t) => [site(t, 'negocio'), site(t)])
  const list = await listClients(fakeAdmin(rows), { all: async () => new Map() })
  assert.deepEqual(list.map((c) => c.plan), rows.map((r) => r.plan))
})

// seo-y-analitica T7: identificadores de analítica que carga la agencia.
test('S11: parseAnalytics recorta, deja vacío = quitar y rechaza formatos inválidos', () => {
  assert.deepEqual(parseAnalytics('  G-ABC123\n', ' 123456789 '), { ok: true, values: { ga4_id: 'G-ABC123', meta_pixel_id: '123456789' } })
  assert.deepEqual(parseAnalytics('', '   '), { ok: true, values: { ga4_id: null, meta_pixel_id: null } })
  assert.equal(parseAnalytics(`G-${'A'.repeat(20)}`, '1'.repeat(20)).ok, true)
  for (const ga4 of ['g-abc123', 'G-abc123', 'G-ABC', `G-${'A'.repeat(21)}`, 'UA-12345', 'G-ABC 123', 'G-ABC123\nG-ABC123', 'G-ABC123<', undefined, null, 5]) {
    assert.deepEqual(parseAnalytics(ga4, ''), { ok: false, message: 'El ID de Google Analytics 4 es «G-» seguido de 4 a 20 letras mayúsculas o números. Ejemplo: G-AB12CD34EF.' }, String(ga4))
  }
  for (const pixel of ['1234', '1'.repeat(21), '12 345', '12345a', '-12345', '12345\n6', undefined, 12345]) {
    assert.deepEqual(parseAnalytics('', pixel), { ok: false, message: 'El ID del Meta Pixel son solo números, de 5 a 20. Ejemplo: 123456789012345.' }, String(pixel))
  }
})

test('S10: guardar la analítica escribe solo esas dos columnas de ese sitio; vacío las quita', async () => {
  const admin = fakeAdmin([site('landing')])
  assert.deepEqual(await setAnalytics(admin, 'sitio-1', ' G-ABC123 ', ''), { status: 'saved', ga4Id: 'G-ABC123', metaPixelId: null })
  assert.deepEqual(await setAnalytics(admin, 'sitio-1', '', ''), { status: 'saved', ga4Id: null, metaPixelId: null })
  assert.deepEqual(admin.writes, [
    { values: { ga4_id: 'G-ABC123', meta_pixel_id: null }, column: 'site_id', id: 'sitio-1' },
    { values: { ga4_id: null, meta_pixel_id: null }, column: 'site_id', id: 'sitio-1' },
  ])
})

test('S10: analítica con id o formato inválido no escribe; cero filas o un fallo de la base es un error', async () => {
  for (const [id, ga4] of [['a/b', 'G-ABC123'], [undefined, 'G-ABC123'], ['sitio-1', 'G-abc']]) {
    const admin = fakeAdmin([site('landing')])
    assert.equal((await setAnalytics(admin, id, ga4, '')).status, 'invalid')
    assert.deepEqual(admin.writes, [])
  }
  assert.deepEqual(await setAnalytics(fakeAdmin([site('landing')], { gone: true }), 'sitio-1', '', ''), { status: 'not_found', message: 'Ese cliente ya no existe.' })
  assert.deepEqual(await setAnalytics(fakeAdmin([site('landing')], { writeError: true }), 'sitio-1', '', ''), { status: 'failed', message: 'No se pudo guardar la analítica. Intentá de nuevo.' })
})

test('S10: la lista dice qué identificadores tiene cada cliente, y funciona sin las columnas', async () => {
  const rows = [{ ...site('landing'), ga4_id: 'G-ABC123', meta_pixel_id: '12345' }, site('landing')]
  const list = await listClients(fakeAdmin(rows), { all: async () => new Map() })
  assert.deepEqual(list.map((c) => [c.ga4Id, c.metaPixelId]), [['G-ABC123', '12345'], [null, null]])
})

test('S1: cualquier otro se rechaza', () => {
  for (const t of ['Portfolio', 'x', 5, {}]) assert.equal(parseTemplate(t), null)
})
