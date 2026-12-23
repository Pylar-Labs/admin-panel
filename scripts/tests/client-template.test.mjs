// S1 (panel-multi-template): validación pura del template elegido en el alta.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseTemplate, parsePlan, plansFor, TEMPLATE_LABEL } from '../../src/lib/clients/template.ts'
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

test('S1: cualquier otro se rechaza', () => {
  for (const t of ['Portfolio', 'x', 5, {}]) assert.equal(parseTemplate(t), null)
})
