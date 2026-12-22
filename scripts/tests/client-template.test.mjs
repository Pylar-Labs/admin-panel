// S1 (panel-multi-template): validación pura del template elegido en el alta.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseTemplate } from '../../src/lib/clients/template.ts'

test('S1: sin template → landing; landing y portfolio se aceptan', () => {
  assert.equal(parseTemplate(undefined), 'landing')
  assert.equal(parseTemplate('landing'), 'landing')
  assert.equal(parseTemplate('portfolio'), 'portfolio')
})

test('S1: cualquier otro (incluso profesional/restaurante) se rechaza', () => {
  for (const t of ['profesional', 'restaurante', 'Portfolio', 'x', 5, {}]) assert.equal(parseTemplate(t), null)
})
