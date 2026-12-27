// T7: estado de la barra de guardado, «sin guardar» y campo al que lleva «Completar».
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { barState, isDirty, anchorFor, cardOf, pendingDetail, dialogFieldFor } from '../../src/lib/save-bar.ts'
import { writeError } from '../../src/lib/site-load.ts'
import { writeFailureText } from '../../src/lib/utils.ts'
import { FIELDS_BY_TEMPLATE } from '../../src/lib/publish/locate-errors.ts'

test('S12: «sin guardar» tiene prioridad y sin estado de publicación no se afirma nada', () => {
  const of = (o) => barState({ dirty: false, isAdmin: false, publication: 'up_to_date', ...o })
  assert.equal(of({ dirty: true, publication: 'pending' }), 'unsaved')
  assert.equal(of({ publication: 'pending' }), 'pending')
  assert.equal(of({ publication: 'failed' }), 'pending')
  assert.equal(of({}), 'up_to_date')
  assert.equal(of({ publication: null }), 'checking')
  assert.equal(of({ publication: 'unknown' }), null)
  assert.equal(of({ publication: 'publishing' }), null)
  assert.equal(of({ isAdmin: true, publication: 'pending' }), 'saved')
  assert.equal(of({ isAdmin: true, dirty: true }), 'unsaved')
})

test('S12: «sin guardar» compara contra lo último guardado', () => {
  assert.equal(isDirty({ a: 'x', rows: [] }, { a: 'x', rows: [] }), false)
  assert.equal(isDirty({ a: 'x', rows: [''] }, { a: 'x', rows: [] }), true)
})

test('S14: todo campo que puede faltar lleva a un elemento', () => {
  for (const [template, fields] of Object.entries(FIELDS_BY_TEMPLATE)) {
    for (const [path, [section, field]] of Object.entries(fields)) {
      if (path === 'plan') continue // lo corrige la agencia
      assert.ok(anchorFor({ section, field }, path), `${template} ${path}`)
    }
  }
  const at = (section, field, path, source) => anchorFor({ section, field, source }, path)
  assert.equal(at('negocio', 'Botón principal', 'hero.ctaPrimary.href'), 'cta-primary-href')
  assert.equal(at('catalogo', 'Precio', 'products[2].price', { table: 'products', id: 'p1' }), 'item-p1')
  assert.equal(at('pagina', 'Título del bloque', 'page.blocks[1].title'), 'block-1')
  assert.equal(at('negocio', 'Un dato de tu web', 'x'), null)
  assert.equal(cardOf('address', false), 's-contacto')
  assert.equal(cardOf('address', true), 's-ubicacion')
})

test('S12: una escritura fallida sin texto (PATCH 500) sigue siendo un fallo', () => {
  assert.equal(writeError(null), null)
  assert.equal(writeError({ message: 'x' }), 'x')
  for (const error of [{}, { message: '' }]) assert.ok(writeError(error))
})

test('S12: no se dice que se puede publicar hasta saber qué falta', () => {
  assert.deepEqual(pendingDetail('loading', 0), { text: 'Comprobando si falta algo…', action: null })
  assert.deepEqual(pendingDetail('failed', 0), { text: null, action: 'publish' })
  assert.deepEqual(pendingDetail('ok', 0), { text: 'Cuando quieras, publicalo.', action: 'publish' })
  assert.deepEqual(pendingDetail('ok', 4), { text: 'Faltan 4 datos para poder publicar.', action: 'missing' })
})

test('S14: «Completar» sobre un elemento llega al campo de su diálogo', () => {
  assert.equal(dialogFieldFor('Ícono'), 'svc-icon')
  const items = /^(services|testimonials|products|menu\.categories\[\]\.dishes)\[\]\./
  for (const [template, fields] of Object.entries(FIELDS_BY_TEMPLATE)) {
    for (const [path, [, field]] of Object.entries(fields)) {
      if (items.test(path)) assert.ok(dialogFieldFor(field), `${template} ${path}`)
    }
  }
})

test('S12: un borrado fallido no dice «no se pudo guardar»', () => {
  assert.match(writeFailureText('x', true), /No se pudo eliminar/)
  assert.doesNotMatch(writeFailureText('x', true), /guardar/)
  assert.match(writeFailureText('x', false), /No se pudo guardar/)
})
