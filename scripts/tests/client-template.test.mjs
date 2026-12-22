// S1 (panel-multi-template): validación pura del template elegido en el alta.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseTemplate, parsePlan, TEMPLATE_LABEL } from '../../src/lib/clients/template.ts'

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

test('S12: en otro template no se guarda plan', () => {
  for (const t of ['landing', 'portfolio', 'profesional']) assert.equal(parsePlan(t, 'negocio'), undefined)
})

test('S1: cualquier otro se rechaza', () => {
  for (const t of ['Portfolio', 'x', 5, {}]) assert.equal(parseTemplate(t), null)
})
