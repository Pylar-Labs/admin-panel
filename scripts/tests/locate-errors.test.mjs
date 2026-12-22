// Spec 002 (RF-2, RF-12): cada error del contrato se liga a la sección y el campo del panel donde se corrige.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { locateErrors, errorsForSection, anchorsFor, FIELDS_BY_TEMPLATE } from '../../src/lib/publish/locate-errors.ts'
import { buildSiteData } from '../../src/lib/publish/build-site-data.ts'
import { validateSite } from '../../src/lib/contract/vendor/landing/content/site.schema.ts'
import * as portfolio from '../../src/lib/contract/vendor/portfolio/content/site.schema.ts'
import * as profesional from '../../src/lib/contract/vendor/profesional/content/site.schema.ts'

const err = (path, code, extra = {}) => ({ path, code, message: `msg ${path}`, ...extra })
const prod = (id, extra = {}) => ({ id, name: `Producto ${id}`, description: 'd', image: 'https://x/p.png', price: 10, ...extra })
const src = (table, ids) => Object.fromEntries(ids.map((id, i) => [`${table}[${i}]`, { table, id: `row-${id}` }]))
const where = (located, i = 0) => located[i].locations.map((l) => `${l.section}:${l.field}${l.item ? `:${l.item}` : ''}`)

test('un error de un elemento de lista dice sección, campo y nombre del elemento', () => {
  const data = { products: [prod('a', { name: 'Mate' })] }
  const [e] = locateErrors([err('products[0].price', 'price_not_positive')], data, src('products', ['a']))
  assert.deepEqual(e.locations, [{ section: 'catalogo', field: 'Precio', item: 'Mate', source: { table: 'products', id: 'row-a' } }])
  assert.equal(e.code, 'price_not_positive')
  assert.equal(e.message, 'msg products[0].price')
})

test('campos sueltos de cada sección del panel', () => {
  const data = { services: [{ title: 'Corte' }], testimonials: [{ name: 'Ana' }] }
  const located = locateErrors(
    [err('name', 'empty'), err('language', 'unknown_language'), err('hero.headline', 'too_long'), err('about.stats[1].value', 'too_long'),
      err('social.instagram', 'invalid_url'), err('services[0].icon', 'unknown_icon'), err('testimonials[0].rating', 'invalid_rating'),
      err('productGridConfig.currency', 'unknown_currency'), err('sections.contact.title', 'too_long')],
    data, { ...src('services', ['s']), ...src('testimonials', ['t']) }
  )
  assert.deepEqual(located.map((l) => `${l.locations[0].section}:${l.locations[0].field}`), [
    'negocio:Nombre del negocio', 'negocio:Idioma de la web', 'negocio:Título principal', 'negocio:Cifras de «Quiénes somos»',
    'redes:Instagram', 'servicios:Ícono', 'testimonios:Estrellas', 'catalogo:Ajustes del catálogo', 'negocio:Títulos de las secciones',
  ])
  assert.equal(located[5].locations[0].item, 'Corte')
  assert.equal(located[6].locations[0].item, 'Ana')
})

test('contacto sin email ni teléfono se liga a los dos campos', () => {
  const [e] = locateErrors([err('contact', 'missing_contact_method')], {}, {})
  assert.deepEqual(where([e]), ['negocio:Email de contacto', 'negocio:Teléfono'])
})

test('identificador repetido se liga a todos los productos que lo comparten', () => {
  const data = { products: [prod('igual', { name: 'Uno' }), prod('otro', { name: 'Dos' }), prod('igual', { name: 'Tres' })] }
  const [e] = locateErrors([err('products[2].id', 'duplicate_id')], data, src('products', ['a', 'b', 'c']))
  assert.deepEqual(where([e]), ['catalogo:Identificador:Uno', 'catalogo:Identificador:Tres'])
})

test('categorías inconsistentes: todos los productos de esa categoría', () => {
  const data = { products: [prod('a', { name: 'Uno', category: 'Ropa' }), prod('b', { name: 'Dos', category: 'Hogar' }), prod('c', { name: 'Tres', category: 'ropa ' })] }
  const [e] = locateErrors([err('products[2].category', 'inconsistent_category')], data, src('products', ['a', 'b', 'c']))
  assert.deepEqual(where([e]), ['catalogo:Categoría:Uno', 'catalogo:Categoría:Tres'])
})

test('más de 12 categorías: el campo categoría de todos los productos con categoría', () => {
  const data = { products: Array.from({ length: 13 }, (_, i) => prod(`p${i}`, { category: `C${i}` })).concat(prod('sin')) }
  const [e] = locateErrors([err('products', 'too_many_categories')], data, src('products', data.products.map((p) => p.id)))
  assert.equal(e.locations.length, 13)
  assert.ok(e.locations.every((l) => l.section === 'catalogo' && l.field === 'Categoría'))
})

test('botón a una sección que no existirá: el botón y la sección que falta', () => {
  const [e] = locateErrors([err('hero.ctaPrimary.href', 'unknown_anchor')], { hero: { ctaPrimary: { href: '#productos' } } }, {})
  assert.deepEqual(where([e]), ['negocio:Botón principal', 'catalogo:Productos'])
  const [t] = locateErrors([err('hero.ctaSecondary.href', 'unknown_anchor')], { hero: { ctaSecondary: { href: '#testimonios' } } }, {})
  assert.deepEqual(where([t]), ['negocio:Botón secundario', 'testimonios:Testimonios'])
})

test('lista completa mal (mínimo de servicios) y ruta desconocida no rompen', () => {
  const located = locateErrors([err('services', 'too_few'), err('algo.raro', 'invalid_value')], {}, {})
  assert.deepEqual(where(located, 0), ['servicios:Lista de servicios'])
  assert.equal(located[1].locations.length, 1)
})

test('RF-12: se filtra por sección y un error con varias ubicaciones aparece en todas', () => {
  const data = { hero: { ctaPrimary: { href: '#productos' } } }
  const located = locateErrors([err('hero.ctaPrimary.href', 'unknown_anchor'), err('name', 'empty')], data, {})
  assert.deepEqual(errorsForSection(located, 'negocio').map((e) => e.path), ['hero.ctaPrimary.href', 'name'])
  assert.deepEqual(errorsForSection(located, 'catalogo').map((e) => e.path), ['hero.ctaPrimary.href'])
  assert.deepEqual(errorsForSection(located, 'servicios'), [])
})

test('de punta a punta: datos rotos armados desde el panel quedan todos ubicados', () => {
  const config = { site_id: 's', language: 'fr', business_name: '', whatsapp: 'abc', hero_title: 'T', hero_subtitle: 'S', about_title: 'A', about_body: 'B', about_stats: [], about_highlights: [], currency: 'ARS', show_prices: true, group_by_category: false, section_titles: {}, hero_cta_primary_label: 'Ir', hero_cta_primary_href: '#productos' }
  const products = [{ id: 'p1', site_id: 's', name: 'Mate', description: 'd', price: 0, image_url: 'no-url', order: 1, active: true, slug: 'mate' }]
  const { data, sources } = buildSiteData({ config, services: [{ id: 'v1', site_id: 's', title: 'Corte', description: 'd', icon: 'Heart', order: 1, active: true }], products: [], testimonials: [] })
  const report = validateSite(data)
  const located = locateErrors(report.errors, data, sources)
  assert.equal(located.length, report.errors.length)
  assert.ok(located.every((l) => l.locations.length >= 1 && l.locations.every((x) => x.section && x.field)))
  assert.ok(located.some((l) => l.code === 'unknown_anchor' && l.locations.some((x) => x.section === 'catalogo')))
  void products
})

test('portfolio: los avisos dicen «proyecto» y sus campos propios tienen sección y nombre', () => {
  const data = { hero: { ctaPrimary: { href: '#proyectos' } }, products: [prod('a', { name: 'Boda' })] }
  const errors = [err('products', 'too_many'), err('products[0]', 'invalid_type'), err('hero.ctaPrimary.href', 'unknown_anchor'), err('productGridConfig.ctaLabel', 'too_long'),
    err('profession', 'required'), err('cv', 'invalid_url'), err('hero.image', 'invalid_url'), err('products[0].link', 'invalid_url')]
  const located = locateErrors(errors, data, {}, 'portfolio')
  assert.deepEqual(located.map((_, i) => where(located, i)), [
    ['catalogo:Lista de proyectos'], ['catalogo:Proyecto:Boda'], ['negocio:Botón principal', 'catalogo:Proyectos'], ['catalogo:Ajustes de proyectos'],
    ['negocio:Profesión'], ['negocio:Enlace al CV'], ['imagenes:Imagen principal'], ['catalogo:Enlace:Boda'],
  ])
})

test('portfolio: un destino de landing guardado se corrige en Mi negocio, no en una sección que no ve', () => {
  for (const href of ['#testimonios', '#servicios', '#productos']) {
    const [e] = locateErrors([err('hero.ctaPrimary.href', 'unknown_anchor')], { hero: { ctaPrimary: { href } } }, {}, 'portfolio')
    assert.deepEqual(where([e]), ['negocio:Botón principal'])
  }
})

test('un campo de elemento desconocido no rompe: se nombra el elemento', () => {
  const [e] = locateErrors([err('products[0].zz', 'unrecognized_field')], { products: [prod('a', { name: 'Mate' })] }, {})
  assert.deepEqual(where([e]), ['catalogo:Producto:Mate'])
})

test('portfolio: los destinos que ofrece la pantalla son exactamente los que admite su validador', () => {
  const site = (href) => ({ products: [{ id: 'a', name: 'A', description: 'd', image: 'https://x/a.png' }], hero: { headline: 'T', subheadline: 'S', ctaPrimary: { label: 'Ir', href } } })
  const anchorError = (href) => portfolio.validateSite(site(href)).errors.find((e) => e.code === 'unknown_anchor')
  const offered = anchorsFor('portfolio').map(([href]) => href)
  assert.deepEqual([...offered].sort(), [...anchorError('#zzz').expected].sort())
  for (const href of offered) assert.equal(anchorError(href), undefined, href)
  assert.deepEqual(anchorsFor(null).map(([href]) => href), ['#inicio', '#nosotros', '#servicios', '#contacto', '#productos', '#testimonios'])
})

test('profesional: los destinos que ofrece la pantalla son exactamente los que admite su validador', () => {
  // Con todo cargado, el validador admite todas las secciones.
  const site = (href) => ({ about: {}, products: [{}], testimonials: [{}], hero: { ctaPrimary: { href } } })
  const anchorError = (href) => profesional.validateSite(site(href)).errors.find((e) => e.code === 'unknown_anchor')
  const offered = anchorsFor('profesional').map(([href]) => href)
  assert.deepEqual(offered, ['#inicio', '#servicios', '#sobre-mi', '#productos', '#testimonios', '#contacto'])
  assert.deepEqual([...offered].sort(), [...anchorError('#zzz').expected].sort())
})

const PROFESSIONAL_OWN = [
  'specialty', 'hero.photo.src', 'hero.photo.alt',
  'about.education[0].title', 'about.education[0].place', 'about.education[0].period',
  'about.experience[0].title', 'about.experience[0].place', 'about.experience[0].period',
  'booking.calcomUrl', 'pages.services', 'pages.about', 'pages.contact',
]

test('profesional: cada ruta propia tiene su campo en el panel', () => {
  const located = locateErrors(PROFESSIONAL_OWN.map((path) => err(path, 'empty')), {}, {}, 'profesional')
  // Sin campo propio, `field` sería el texto genérico.
  for (const e of located) assert.notEqual(e.locations[0].field, 'Un dato de tu web', e.path)
})

test('profesional: la sección se llama «Sobre mí»', () => {
  const paths = ['about', 'about.title', 'about.body', 'about.stats[0].value', 'about.highlights[0]']
  const located = locateErrors(paths.map((path) => err(path, 'empty')), {}, {}, 'profesional')
  assert.deepEqual(located.map((l) => l.locations[0].field), ['Sobre mí', 'Título de «Sobre mí»', 'Texto de «Sobre mí»', 'Cifras de «Sobre mí»', 'Destacados de «Sobre mí»'])
})

// S11: lo que lee el cliente nombra el campo del panel, nunca la ruta del contrato.
const TECHNICAL = /(El campo|La lista|en|exista) "|[a-z]\[\d*\]|\b[a-z]+[A-Za-z]*\.[a-z][A-Za-z]+/

test('S11: ningún aviso muestra una ruta técnica, en ninguna ruta conocida de los tres templates', () => {
  const raw = (path) => [
    { path, code: 'required', message: `El campo "${path}" es obligatorio.` },
    { path, code: 'too_many', message: `La lista "${path}" admite como máximo 3 elemento(s).` },
  ]
  for (const [template, fields] of Object.entries(FIELDS_BY_TEMPLATE)) {
    const paths = [...Object.keys(fields).map((p) => p.replaceAll('[]', '[0]')), 'sections.contact.title', 'algo.raro', 'products[0].zz']
    for (const e of locateErrors(paths.flatMap(raw), {}, {}, template)) assert.doesNotMatch(e.message, TECHNICAL, `${template}: ${e.message}`)
  }
  const [alt, list, unknown] = locateErrors([...raw('hero.photo.alt').slice(0, 1), raw('about.education')[1], ...raw('algo.raro').slice(0, 1)], {}, {}, 'profesional')
  assert.equal(alt.message, 'El campo «Texto alternativo de la foto» es obligatorio.')
  assert.equal(list.message, 'La lista «Formación» admite como máximo 3 elemento(s).')
  assert.equal(unknown.message, 'El campo «Un dato de tu web» es obligatorio.')
})

test('S11: con los validadores reales tampoco queda ninguna ruta (reglas entre campos incluidas)', () => {
  const product = { id: 'x', name: 'Mate', description: 'd', image: 'https://x/a.png' }
  const data = { contact: {}, hero: { ctaPrimary: { label: 'Ir', href: '#nada' } }, pages: { about: true }, products: [product, { ...product, price: 1.5 }], productGridConfig: { currency: 'CLP', groupByCategory: true }, zz: 1 }
  for (const [template, validate] of [[null, validateSite], ['portfolio', portfolio.validateSite], ['profesional', profesional.validateSite]]) {
    for (const e of locateErrors(validate(data).errors, data, {}, template)) assert.doesNotMatch(e.message, TECHNICAL, `${template}: ${e.message}`)
  }
})
