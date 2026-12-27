// Un formulario solo se edita con los datos de SU sitio bien leídos: un error de lectura no es «sin fila».
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { unwrapRead, loadState, afterRead } from '../../src/lib/site-load.ts'

const src = (path) => readFileSync(new URL(`../../src/${path}`, import.meta.url), 'utf8')

test('getSiteConfig no ignora el error de lectura', () => {
  const body = src('lib/supabase/queries.ts').match(/function getSiteConfig\([\s\S]*?\n\}/)[0]
  assert.match(body, /return unwrapRead/)
})

test('toda página que guarda site_config pasa por la compuerta', () => {
  const pages = readdirSync(new URL('../../src/app/admin', import.meta.url), { recursive: true })
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => f.endsWith('page.tsx') && src(`app/admin/${f}`).includes('upsertSiteConfig('))
  assert.deepEqual(pages.sort(), ['catalogo/page.tsx', 'imagenes/page.tsx', 'negocio/page.tsx', 'pagina/page.tsx', 'redes/page.tsx'])
  for (const page of pages) {
    assert.match(src(`app/admin/${page}`), /export default function \w+\(\) \{\s*return <SiteConfigGate>/, page)
  }
})

test('un error de lectura lanza; sin fila devuelve null', () => {
  assert.throws(() => unwrapRead({ data: null, error: { message: 'Failed to fetch' } }), /Failed to fetch/)
  assert.equal(unwrapRead({ data: null, error: null }), null)
  assert.deepEqual(unwrapRead({ data: { a: 1 }, error: null }), { a: 1 })
})

test('cargando / error / listo, solo con la respuesta del pedido actual', () => {
  const ok = { key: 'a#0', ok: true, data: null }
  assert.deepEqual(loadState(null, ok), { status: 'loading' })
  assert.deepEqual(loadState('a#0', null), { status: 'loading' })
  assert.deepEqual(loadState('b#0', ok), { status: 'loading' }, 'datos de otro sitio')
  assert.deepEqual(loadState('a#1', { key: 'a#0', ok: false }), { status: 'loading' }, 'reintento')
  assert.deepEqual(loadState('a#0', { key: 'a#0', ok: false }), { status: 'error' })
  assert.deepEqual(loadState('a#0', ok), { status: 'ready', data: null })
})

test('S14: una lista solo está «ready» si se leyó; un fallo es error y no borra lo ya leído', () => {
  assert.deepEqual(afterRead({ status: 'loading' }, null), { status: 'error' })
  assert.deepEqual(afterRead({ status: 'loading' }, []), { status: 'ready', data: [] })
  const ready = { status: 'ready', data: ['a'] }
  assert.deepEqual(afterRead(ready, null), ready)
})

test('S10: galería, servicios y testimonios no convierten una lectura fallida en «vacío»', () => {
  for (const name of ['getGallery', 'getServices', 'getTestimonials']) {
    const body = src('lib/supabase/queries.ts').match(new RegExp(`function ${name}\\([\\s\\S]*?\\n\\}`))[0]
    assert.match(body, /return unwrapRead/, name)
  }
})
