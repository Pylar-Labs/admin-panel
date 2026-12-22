// S4: secciones del panel según el template del sitio.
import { test } from 'node:test'
import assert from 'node:assert/strict'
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
