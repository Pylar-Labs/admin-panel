// S14: lógica pura de las pantallas de restaurante (menú, página propia y lectura de datos `jsonb`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { textList, statList, titlesForm, hoursForm, pageForm, pageColumn, usedCategories, featuredCount, buttonMode } from '../../src/lib/restaurant.ts'

const WEIRD = [null, undefined, 'x', 7, {}, []]

test('jsonb nulo, ausente o raro se lee como vacío, sin lanzar', () => {
  for (const v of WEIRD) {
    assert.deepEqual(textList(v), [], String(v))
    assert.deepEqual(statList(v), [], String(v))
    assert.deepEqual(titlesForm(v, ['menu']), { menu: { title: '', subtitle: '' } })
    assert.equal(hoursForm(v).lunes, '')
    assert.deepEqual(pageForm(v), { slug: '', title: '', blocks: [{ title: '', text: '', image_url: '', image_alt: '' }] })
  }
  assert.deepEqual(textList([null, 'a', 3]), ['', 'a', ''])
  assert.deepEqual(statList([null, { value: '1' }]), [{ value: '', label: '' }, { value: '1', label: '' }])
  assert.equal(hoursForm({ lunes: 9, martes: '10 a 12' }).lunes, '')
  assert.equal(hoursForm({ martes: '10 a 12' }).martes, '10 a 12')
  assert.equal(pageForm({ blocks: [null, { image: 'x' }] }).blocks.length, 2)
})

test('página propia: vacía del todo se guarda nula; los bloques vacíos se descartan y la foto va como en el contrato', () => {
  assert.equal(pageColumn(pageForm(null)), null)
  const page = { slug: ' historia ', title: 'Historia', blocks: [{ title: 'A', text: 'B', image_url: 'https://x/a.png', image_alt: 'Foto' }, { title: '', text: ' ', image_url: '', image_alt: '' }, { title: 'C', text: '', image_url: '', image_alt: '' }] }
  const saved = { slug: 'historia', title: 'Historia', blocks: [{ title: 'A', text: 'B', image: { url: 'https://x/a.png', alt: 'Foto' } }, { title: 'C', text: '' }] }
  assert.deepEqual(pageColumn(page), saved)
  assert.deepEqual(pageColumn(pageForm(saved)), saved)
})

test('categorías ya usadas: sin repetir, sin vacías y en orden', () => {
  assert.deepEqual(usedCategories([{ category: 'Pizzas' }, { category: null }, { category: ' Pizzas ' }, { category: 'Postres' }]), ['Pizzas', 'Postres'])
})

test('destacados: cuenta los activos y el que se está editando una sola vez', () => {
  const items = [{ id: 'a', featured: true, active: true }, { id: 'b', featured: true, active: false }, { id: 'c', featured: false, active: true }, { id: 'd', featured: true, active: true }]
  assert.equal(featuredCount(items), 2)
  assert.equal(featuredCount(items, 'a', true), 2)
  assert.equal(featuredCount(items, 'a', false), 1)
  assert.equal(featuredCount(items, 'c', true), 3)
})

test('modo del botón: ausente o raro es «consultar»', () => {
  for (const v of [null, undefined, 'x', 3]) assert.equal(buttonMode(v), 'consultar')
  assert.equal(buttonMode('reservar'), 'reservar')
  assert.equal(buttonMode('pedir'), 'pedir')
})
