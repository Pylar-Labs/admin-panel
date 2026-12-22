// S4: secciones del panel según el template del sitio.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { examplesFor } from '../../src/lib/examples.ts'
import { sectionsFor, mainImageOnly, COMMON_SECTIONS } from '../../src/lib/sections.ts'

test('template aún desconocido: ni Servicios, ni Testimonios, ni Catálogo', () => {
  assert.deepEqual(COMMON_SECTIONS, ['negocio', 'imagenes', 'redes', 'publicar', 'cuenta'])
})

const LANDING = ['negocio', 'imagenes', 'servicios', 'catalogo', 'testimonios', 'redes', 'publicar', 'cuenta']

test('landing, ausente o nulo: todas las secciones de hoy', () => {
  assert.deepEqual(sectionsFor('landing'), LANDING)
  assert.deepEqual(sectionsFor(null), LANDING)
  assert.deepEqual(sectionsFor(undefined), LANDING)
})

test('solo la imagen principal (sin logo ni galería): portfolio y profesional', () => {
  for (const t of ['portfolio', 'profesional']) assert.equal(mainImageOnly(t), true)
  for (const t of ['landing', null, undefined]) assert.equal(mainImageOnly(t), false)
})

test('portfolio: sin servicios ni testimonios', () => {
  assert.deepEqual(sectionsFor('portfolio'), LANDING.filter((s) => s !== 'servicios' && s !== 'testimonios'))
})

test('S11: los ejemplos de profesional y portfolio no son de comercio; la landing conserva los suyos', () => {
  const COMMERCE = /La Esquina|Bienvenidos|al mejor precio|negocio|Corte de cabello|Torta|Postres|Clienta/i
  for (const template of ['profesional', 'portfolio']) assert.doesNotMatch(Object.values(examplesFor(template)).join(' | '), COMMERCE, template)
  const landing = examplesFor('landing')
  assert.equal(landing.businessName, 'Ej: La Esquina')
  assert.equal(landing.headline, 'Bienvenidos a nuestro local')
  assert.equal(landing.product, 'Ej: Torta de chocolate')
  assert.equal(landing.service, 'Ej: Corte de cabello')
  assert.deepEqual(examplesFor(null), landing)
})

test('S14: restaurante sin servicios ni testimonios; «Página propia» solo con Negocio+', () => {
  const base = LANDING.filter((s) => s !== 'servicios' && s !== 'testimonios')
  for (const plan of [undefined, null, 'esencial', 'catalogo']) assert.deepEqual(sectionsFor('restaurante', plan), base, String(plan))
  assert.deepEqual(sectionsFor('restaurante', 'negocio'), ['negocio', 'imagenes', 'catalogo', 'pagina', 'redes', 'publicar', 'cuenta'])
  assert.deepEqual(sectionsFor('landing', 'negocio'), LANDING)
})

test('S14: los ejemplos de restaurante hablan de comida', () => {
  assert.equal(examplesFor('restaurante').product, 'Ej: Milanesa napolitana')
  assert.equal(examplesFor('restaurante').category, 'Ej: Platos principales')
})

test('S11: la etiqueta «admin» del menú solo la ve la agencia', () => {
  const sidebar = readFileSync(new URL('../../src/components/admin/Sidebar.tsx', import.meta.url), 'utf8')
  const badges = sidebar.split('\n').filter((l) => l.includes('>admin</span>'))
  assert.ok(badges.length >= 1)
  for (const line of badges) assert.match(line, /isAdmin &&/)
})
