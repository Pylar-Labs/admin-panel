// Pulidos de la 003: la ruta de un archivo del bucket sale de su URL pública, para borrarlo cuando se quita la imagen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { storagePathFromUrl, safeFileName, removedMainImages, uniquePath, saveThenRemove, publishedImages } from '../../src/lib/storage.ts'

test('S14: en restaurante las fotos van en lo publicado y no se borran; en landing sí', () => {
  for (const t of ['restaurante', 'portfolio', 'profesional']) assert.equal(publishedImages(t), true, t)
  for (const t of ['landing', null, undefined]) assert.equal(publishedImages(t), false)
  const page = readFileSync(new URL('../../src/app/admin/imagenes/page.tsx', import.meta.url), 'utf8')
  assert.match(page, /removedMainImages\(published,/)
  assert.match(page, /published \? \[\] : \[url\]/)
})

test('al quitar logo o imagen principal: landing borra sus archivos; portfolio no (la web publicada los usa)', () => {
  const saved = { logo: 'logo-url', hero: 'hero-url' }
  const none = { logo: null, hero: null }
  assert.deepEqual(removedMainImages(false, saved, none), ['logo-url', 'hero-url'])
  assert.deepEqual(removedMainImages(false, saved, saved), [])
  assert.deepEqual(removedMainImages(true, saved, none), [])
})

const BASE = 'https://eplnsjdvjawwijokoerk.supabase.co/storage/v1/object/public/images'

test('saca la ruta de una URL pública y descarta el ?t= de la caché', () => {
  assert.equal(storagePathFromUrl(`${BASE}/sitio-a/gallery/1700000000000-foto.png?t=1700000000999`, 'images'), 'sitio-a/gallery/1700000000000-foto.png')
  assert.equal(storagePathFromUrl(`${BASE}/sitio-a/logo`, 'images'), 'sitio-a/logo')
})

test('decodifica espacios y acentos del nombre', () => {
  assert.equal(storagePathFromUrl(`${BASE}/sitio-a/gallery/1-mi%20foto%20ni%C3%B1o.png`, 'images'), 'sitio-a/gallery/1-mi foto niño.png')
})

test('URL externa, de otro bucket, vacía o inválida: no hay nada que borrar', () => {
  assert.equal(storagePathFromUrl('https://example.com/imagen.png', 'images'), null)
  assert.equal(storagePathFromUrl('https://x.supabase.co/storage/v1/object/public/otro-bucket/sitio-a/logo', 'images'), null)
  assert.equal(storagePathFromUrl('', 'images'), null)
  assert.equal(storagePathFromUrl(null, 'images'), null)
  assert.equal(storagePathFromUrl(undefined, 'images'), null)
  assert.equal(storagePathFromUrl('no es una url', 'images'), null)
  assert.equal(storagePathFromUrl(`${BASE}/`, 'images'), null)
})

test('con carpeta: solo devuelve rutas dentro de esa carpeta (nunca la de otro sitio)', () => {
  assert.equal(storagePathFromUrl(`${BASE}/sitio-a/logo`, 'images', 'sitio-a'), 'sitio-a/logo')
  assert.equal(storagePathFromUrl(`${BASE}/sitio-b/logo`, 'images', 'sitio-a'), null)
  assert.equal(storagePathFromUrl(`${BASE}/sitio-ab/logo`, 'images', 'sitio-a'), null, 'prefijo parcial no cuenta')
  assert.equal(storagePathFromUrl(`${BASE}/sitio-a/../sitio-b/logo`, 'images', 'sitio-a'), null, 'sin subir de carpeta')
  assert.equal(storagePathFromUrl(`${BASE}/sitio-a/%2e%2e/sitio-b/logo`, 'images', 'sitio-a'), null, 'ni codificado')
})

test('una codificación rota no lanza: devuelve null', () => {
  assert.equal(storagePathFromUrl(`${BASE}/sitio-a/%E0%A4%A`, 'images'), null)
})

// El almacenamiento rechaza claves con `ñ` y otros caracteres (InvalidKey): el nombre se sanea al subir a la galería.
test('safeFileName: quita acentos y la ñ, y cambia espacios y símbolos por guion', () => {
  assert.equal(safeFileName('foto niño.png'), 'foto-nino.png')
  assert.equal(safeFileName('Mi Foto 1.JPG'), 'Mi-Foto-1.JPG')
  assert.equal(safeFileName('canción áéíóú.webp'), 'cancion-aeiou.webp')
  assert.equal(safeFileName('a#b?c%d.png'), 'a-b-c-d.png')
  assert.equal(safeFileName('  muchos   espacios  .gif'), 'muchos-espacios.gif')
})

test('safeFileName: conserva la extensión y los puntos internos', () => {
  assert.equal(safeFileName('a.b.c.png'), 'a.b.c.png')
  assert.equal(safeFileName('foto'), 'foto')
})

test('safeFileName: nombre vacío o sin nada aprovechable → «imagen» con su extensión', () => {
  assert.equal(safeFileName('.png'), 'imagen.png')
  assert.equal(safeFileName('😀.png'), 'imagen.png')
  assert.equal(safeFileName('???.jpg'), 'imagen.jpg')
  assert.equal(safeFileName(''), 'imagen')
})

test('safeFileName: nunca deja rutas ni puntos al inicio, y acota el largo', () => {
  assert.equal(safeFileName('../../x.png'), 'x.png')
  assert.equal(safeFileName('..\\secreto.png'), 'secreto.png')
  const largo = safeFileName(`${'a'.repeat(300)}.png`)
  assert.ok(largo.length <= 84 && largo.endsWith('.png'), `largo ${largo.length}`)
})

test('safeFileName: el resultado solo tiene caracteres que el almacenamiento acepta', () => {
  for (const n of ['foto niño.png', '😀 ñandú #1?.jpeg', 'a/b\\c.png', 'ÁÉÍÓÚ Ü.png']) {
    assert.match(safeFileName(n), /^[A-Za-z0-9._-]+$/, n)
  }
})

// S11: elegir una foto nunca pisa un archivo que ya puede estar publicado.
test('S11: cada subida va a una ruta nueva dentro de la carpeta del sitio', () => {
  const [a, b] = [uniquePath('sitio-a/hero', 'mi foto ñ.png'), uniquePath('sitio-a/hero', 'mi foto ñ.png')]
  assert.notEqual(a, b)
  assert.match(a, /^sitio-a\/hero-[0-9a-f-]{36}-mi-foto-n\.png$/)
})

test('S11: ninguna subida del panel reemplaza archivos y todas usan ruta nueva', () => {
  const src = new URL('../../src/', import.meta.url)
  const uploads = readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.tsx'))
    .flatMap((f) => readFileSync(new URL(f.replaceAll('\\', '/'), src), 'utf8').split('\n').filter((l) => l.includes('.upload(')).map((l) => [f, l]))
  assert.equal(uploads.length, 2, 'ImageUpload (principal, logo, catálogo) y galería')
  for (const [file, line] of uploads) assert.match(line, /upsert: false/, file)
  for (const [file] of uploads) assert.match(readFileSync(new URL(file.replaceAll('\\', '/'), src), 'utf8'), /uniquePath\(/, file)
})

test('S11: en landing, reemplazar logo o imagen principal borra el anterior; en lo publicado, nunca', () => {
  const saved = { logo: 'logo-1', hero: 'hero-1' }
  const next = { logo: 'logo-2', hero: 'hero-2' }
  assert.deepEqual(removedMainImages(false, saved, next), ['logo-1', 'hero-1'])
  assert.deepEqual(removedMainImages(true, saved, next), [])
})

test('S11: el anterior se borra solo tras guardar bien y solo dentro de la carpeta del sitio', async () => {
  const urls = [`${BASE}/sitio-a/logo`, `${BASE}/sitio-b/hero`, 'https://example.com/x.png']
  const run = async (error) => {
    const calls = []
    const result = await saveThenRemove(async () => { calls.push('save'); return { error } }, urls, 'sitio-a', async (path) => calls.push(path))
    return [result, calls]
  }
  assert.deepEqual(await run(null), [null, ['save', 'sitio-a/logo']])
  assert.deepEqual(await run('falló'), ['falló', ['save']])
})

test('S11: no se borra un archivo que sigue en uso', () => {
  assert.deepEqual(removedMainImages(false, { logo: 'X', hero: 'X' }, { logo: 'X', hero: 'Y' }), [])
})
