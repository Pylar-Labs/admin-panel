// S1 (panel-multi-template): validación pura del template elegido en el alta.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseTemplate, TEMPLATE_LABEL } from '../../src/lib/clients/template.ts'

test('S1: sin template → landing; landing y portfolio se aceptan', () => {
  assert.equal(parseTemplate(undefined), 'landing')
  assert.equal(parseTemplate('landing'), 'landing')
  assert.equal(parseTemplate('portfolio'), 'portfolio')
})

test('S7: profesional se ofrece en el alta', () => {
  assert.equal(parseTemplate('profesional'), 'profesional')
  assert.equal(TEMPLATE_LABEL.profesional, 'Profesional')
})

test('S1: cualquier otro (incluso restaurante) se rechaza', () => {
  for (const t of ['restaurante', 'Portfolio', 'x', 5, {}]) assert.equal(parseTemplate(t), null)
})
