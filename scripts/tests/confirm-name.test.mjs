// Spec 006 (RF-3, RF-4): comparación del texto de confirmación para borrar un cliente.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { confirmationMatches, expectedConfirmation } from '../../src/lib/clients/confirm-name.ts'

test('RF-3: ignora mayúsculas y minúsculas', () => {
  assert.equal(confirmationMatches('MI NEGOCIO', 'Mi Negocio'), true)
})

test('RF-3: ignora espacios en los extremos y repetidos entre palabras', () => {
  assert.equal(confirmationMatches('  Mi   Negocio \t', 'Mi Negocio'), true)
})

test('RF-3: las dos formas de escribir una letra acentuada son lo mismo', () => {
  assert.equal(confirmationMatches('Café', 'Café'), true)
  assert.equal(confirmationMatches('Café', 'Café'), true)
})

test('RF-3: las tildes distinguen', () => {
  assert.equal(confirmationMatches('Cafe', 'Café'), false)
  assert.equal(confirmationMatches('Cafe', 'Café'), false)
})

test('RF-3: un texto distinto o incompleto no coincide', () => {
  assert.equal(confirmationMatches('Mi Negocio 2', 'Mi Negocio'), false)
  assert.equal(confirmationMatches('Mi', 'Mi Negocio'), false)
})

test('RF-3, RF-4: vacío o solo espacios nunca coincide, ni con un esperado vacío', () => {
  assert.equal(confirmationMatches('', 'Mi Negocio'), false)
  assert.equal(confirmationMatches('   ', 'Mi Negocio'), false)
  assert.equal(confirmationMatches('', ''), false)
  assert.equal(confirmationMatches('  ', '   '), false)
})

test('RF-4: expectedConfirmation devuelve el nombre, o «eliminar» si está vacío o son solo espacios', () => {
  assert.equal(expectedConfirmation('Mi Negocio'), 'Mi Negocio')
  assert.equal(expectedConfirmation(''), 'eliminar')
  assert.equal(expectedConfirmation('   '), 'eliminar')
})

test('RF-4: sin nombre se confirma escribiendo «eliminar»', () => {
  const expected = expectedConfirmation('')
  assert.equal(confirmationMatches(' ELIMINAR ', expected), true)
  assert.equal(confirmationMatches('', expected), false)
})
