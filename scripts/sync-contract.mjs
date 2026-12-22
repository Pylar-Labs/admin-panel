// Genera src/lib/contract/contract.generated.ts a partir del contrato de cada template (solo lectura).
// Uso: npm run contract:sync. Los límites salen de las descripciones del JSON Schema: si el template cambia
// la redacción, `npm run test` falla (contract-sync.test.mjs) en vez de perder un límite en silencio.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

// Templates soportados: carpeta hermana y archivos del validador que su site.schema.ts importa (portfolio no usa íconos).
export const TEMPLATES = {
  landing: { dir: 'template-landing', vendor: ['content/site.schema.ts', 'content/ui-text.ts', 'content/price-format.ts', 'lib/icons.ts'] },
  portfolio: { dir: 'template-portfolio', vendor: ['content/site.schema.ts', 'content/ui-text.ts', 'content/price-format.ts'] },
  profesional: { dir: 'template-profesional', vendor: ['content/site.schema.ts', 'content/ui-text.ts', 'content/price-format.ts', 'lib/icons.ts'] },
  restaurante: { dir: 'template-restaurante', vendor: ['content/site.schema.ts', 'content/ui-text.ts', 'content/price-format.ts'] },
}
const root = (t) => new URL(`../../${TEMPLATES[t].dir}/`, import.meta.url)
const CONTRACT_DIR = new URL('../src/lib/contract/', import.meta.url)

// Tope de caracteres que dice la descripción de un campo; `null` si no dice ninguno.
function parseLimit(description = '') {
  const m = description.match(/[Mm]áximo (\d+) caracteres/) ?? description.match(/hasta (\d+) caracteres/)
  return m ? { max: Number(m[1]), singleLine: /una sola línea/.test(description) } : null
}

export function buildContract(template = 'landing') {
  const docs = new URL('docs/', root(template))
  const schema = JSON.parse(readFileSync(new URL('site.schema.json', docs), 'utf8'))
  const version = readFileSync(new URL('site-schema.md', docs), 'utf8').match(/Versión del contrato: (\S+)/)?.[1]
  if (!version) throw new Error('No encuentro la versión del contrato en site-schema.md')

  const limits = {}
  const maxItems = {}
  const walk = (node, path) => {
    if (node.type === 'string') {
      const limit = parseLimit(node.description)
      if (limit) limits[path] = limit
    } else if (node.type === 'array') {
      if (node.maxItems) maxItems[path] = node.maxItems
      if (node.items.type === 'string') {
        // Los destacados llevan el tope por elemento en la descripción de la lista: «de 40 caracteres como máximo cada uno».
        const m = node.description?.match(/de (\d+) caracteres como máximo/)
        if (m) limits[`${path}[]`] = { max: Number(m[1]), singleLine: false }
      } else walk(node.items, `${path}[]`)
    } else for (const [k, v] of Object.entries(node.properties ?? {})) walk(v, path ? `${path}.${k}` : k)
  }
  walk(schema, '')

  // Sin `services` (portfolio) no hay íconos: lista vacía.
  const iconsDesc = schema.properties.services?.items.properties.icon.description
  const icons = iconsDesc ? iconsDesc.match(/Uno de: ([^.]+)\./)?.[1].split(', ') : []
  const digits = schema.properties.contact.properties.whatsapp.description.match(/\(de (\d+) a (\d+)\)/)
  if (!icons || !digits) throw new Error('No puedo extraer los íconos o el formato del WhatsApp del contrato')

  return {
    version,
    limits,
    maxItems,
    icons,
    languages: schema.properties.language.enum,
    // Restaurante no tiene `productGridConfig`: la moneda va en el menú.
    currencies: (schema.properties.productGridConfig ?? schema.properties.menu)?.properties.currency?.enum ?? [],
    whatsappDigits: { min: Number(digits[1]), max: Number(digits[2]) },
  }
}

// Validador de cada template (spec 002): copia sus archivos manteniendo la estructura; lo único que cambia es
// `astro/zod` → `zod/v4` (es lo mismo que reexporta astro). Clave = `<template>/<ruta>` bajo src/lib/contract/vendor/.
export function buildVendor() {
  const files = {}
  for (const [t, { dir, vendor }] of Object.entries(TEMPLATES)) {
    for (const f of vendor) {
      const src = `src/${f}`
      // Siempre con \n: en Windows el template puede estar en disco con \r\n y la copia no debe depender de eso.
      const text = readFileSync(new URL(src, root(t)), 'utf8').replace(/\r\n/g, '\n').replaceAll('"astro/zod"', '"zod/v4"')
      files[`${t}/${f}`] = `// GENERADO por scripts/sync-contract.mjs desde ../${dir}/${src} — NO EDITAR (npm run contract:sync).\n${f === 'content/site.schema.ts' ? '/* eslint-disable @typescript-eslint/no-unused-vars -- código copiado tal cual del template */\n' : ''}${text}`
    }
  }
  return files
}

// Un contrato por template; `CONTRACT` (landing) se mantiene para los consumidores que aún no eligen template.
export function renderContract() {
  const all = Object.fromEntries(Object.keys(TEMPLATES).map((t) => [t, buildContract(t)]))
  return `// GENERADO por scripts/sync-contract.mjs desde ../template-*/docs/ — NO EDITAR (npm run contract:sync).\nexport const CONTRACTS = ${JSON.stringify(all, null, 2)} as const\n\nexport const CONTRACT = CONTRACTS.landing\n`
}

// Mapa de validadores por template.
export function renderVendorIndex() {
  const names = Object.keys(TEMPLATES)
  return `// GENERADO por scripts/sync-contract.mjs — NO EDITAR (npm run contract:sync).\n${names.map((t) => `import * as ${t} from './${t}/content/site.schema'\n`).join('')}\nexport const VALIDATORS = { ${names.join(', ')} } as const\n`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const write = (rel, text) => {
    const out = new URL(rel, CONTRACT_DIR)
    mkdirSync(dirname(fileURLToPath(out)), { recursive: true })
    writeFileSync(out, text)
  }
  write('contract.generated.ts', renderContract())
  write('vendor/index.ts', renderVendorIndex())
  for (const [file, text] of Object.entries(buildVendor())) write(`vendor/${file}`, text)
  console.log('Contratos', Object.keys(TEMPLATES).join(', '), '→ src/lib/contract/contract.generated.ts y vendor/')
}
