// Datos de las pantallas de restaurante. Módulo puro (se prueba con `node --test`).
// Las columnas `jsonb` pueden venir ausentes, nulas o con otra forma: se leen como vacías.
import type { AboutStat, ExtraPage, HoursSchedule, MenuButtonMode } from '../types/database.ts'

const text = (v: unknown) => (typeof v === 'string' ? v : '')
const record = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>

export const textList = (v: unknown): string[] => (Array.isArray(v) ? v.map(text) : [])
export const statList = (v: unknown): AboutStat[] =>
  Array.isArray(v) ? v.map((s) => ({ value: text(record(s).value), label: text(record(s).label) })) : []

export const titlesForm = <K extends string>(raw: unknown, keys: readonly K[]) =>
  Object.fromEntries(keys.map((key) => {
    const entry = record(record(raw)[key])
    return [key, { title: text(entry.title), subtitle: text(entry.subtitle) }]
  })) as Record<K, { title: string; subtitle: string }>

const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const
export const hoursForm = (raw: unknown): Required<HoursSchedule> =>
  Object.fromEntries(DAYS.map((day) => [day, text(record(raw)[day])])) as Required<HoursSchedule>

export type BlockForm = { title: string; text: string; image_url: string; image_alt: string }
export type PageForm = { slug: string; title: string; blocks: BlockForm[] }
export const EMPTY_BLOCK: BlockForm = { title: '', text: '', image_url: '', image_alt: '' }

// Siempre al menos un bloque en pantalla: el contrato pide de 1 a 6.
export function pageForm(raw: unknown): PageForm {
  const page = record(raw)
  const blocks = Array.isArray(page.blocks)
    ? page.blocks.map((b) => {
      const block = record(b)
      const image = record(block.image)
      return { title: text(block.title), text: text(block.text), image_url: text(image.url), image_alt: text(image.alt) }
    })
    : []
  return { slug: text(page.slug), title: text(page.title), blocks: blocks.length ? blocks : [{ ...EMPTY_BLOCK }] }
}

// Lo que se guarda en `extra_page`: sin los bloques totalmente vacíos; si no queda nada, nula.
export function pageColumn(form: PageForm): ExtraPage | null {
  const slug = form.slug.trim()
  const blocks = form.blocks
    .filter((b) => [b.title, b.text, b.image_url, b.image_alt].some((v) => v.trim()))
    .map((b) => ({
      title: b.title,
      text: b.text,
      ...(b.image_url || b.image_alt.trim() ? { image: { url: b.image_url, alt: b.image_alt } } : {}),
    }))
  return slug || form.title.trim() || blocks.length ? { slug, title: form.title, blocks } : null
}

export const usedCategories = (items: { category: string | null }[]) =>
  [...new Set(items.map((i) => text(i.category).trim()).filter(Boolean))]

export const MAX_FEATURED = 4
type Dish = { id: string; featured: boolean | null; active: boolean | null }
// Destacados que se publicarían: los activos, más el que se está editando (una sola vez).
export const featuredCount = (items: Dish[], editingId?: string, editing = false) =>
  items.filter((i) => i.featured === true && i.active === true && i.id !== editingId).length + (editing ? 1 : 0)

export const BUTTON_MODES: { value: MenuButtonMode; label: string }[] = [
  { value: 'consultar', label: 'Consultar' },
  { value: 'reservar', label: 'Reservar' },
  { value: 'pedir', label: 'Pedir' },
]
export const buttonMode = (v: unknown): MenuButtonMode => BUTTON_MODES.find((m) => m.value === v)?.value ?? 'consultar'
