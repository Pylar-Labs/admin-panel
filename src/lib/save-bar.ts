// Lógica pura de la barra de guardado y de «Completar» (se prueba con `node --test`).
import type { Location } from './publish/locate-errors.ts'
import type { Publication } from './publish/publish.ts'

export const isDirty = (current: unknown, saved: unknown) => JSON.stringify(current) !== JSON.stringify(saved)

// null = no se afirma nada. La agencia (D1) solo distingue «sin guardar» y «guardado».
export type BarState = 'unsaved' | 'saved' | 'checking' | 'pending' | 'up_to_date' | null

export function barState({ dirty, isAdmin, publication }: { dirty: boolean; isAdmin: boolean; publication: Publication | null }): BarState {
  if (dirty) return 'unsaved'
  if (isAdmin) return 'saved'
  if (publication === null) return 'checking'
  if (publication === 'pending' || publication === 'failed') return 'pending'
  return publication === 'up_to_date' ? 'up_to_date' : null
}

// Nombre del campo (el que da `locate-errors`) → id del elemento en «Mi negocio».
const NEGOCIO: Record<string, string> = {
  'Idioma de la web': 'language', 'Nombre del negocio': 'business_name', 'Eslogan': 'tagline', 'Descripción': 'description',
  'Inicio de la web': 'hero_title', 'Título principal': 'hero_title', 'Subtítulo': 'hero_subtitle',
  'Quiénes somos': 'about_title', 'Título de «Quiénes somos»': 'about_title', 'Texto de «Quiénes somos»': 'about_body',
  'Cifras de «Quiénes somos»': 'about-stats', 'Destacados de «Quiénes somos»': 'about-highlights',
  'Contacto': 'phone', 'Teléfono': 'phone', 'WhatsApp': 'whatsapp', 'Email de contacto': 'email',
  'Ubicación': 'address', 'Dirección': 'address', 'Dirección del local': 'address',
  'Profesión': 'profession', 'Especialidad': 'specialty', 'Enlace al CV': 'cv_url', 'Formación': 'about-education', 'Experiencia': 'about-experience',
  'Enlace de turnos (Cal.com)': 'calcom_url', 'Páginas propias': 'pages', 'Horarios de atención': 'hours-lunes',
  'Mapa de Google Maps': 'map_embed_url', 'Enlace de «Cómo llegar»': 'directions_url', 'Títulos de las secciones': 'section-titles',
}
const CATALOG_SETTINGS: Record<string, string> = {
  'Ajustes del catálogo': 'cat-currency', 'Ajustes de proyectos': 'cat-currency', 'Moneda': 'cat-currency',
  'Texto del botón': 'cat-cta', 'Modo del botón de cada plato': 'cat-mode',
}

// Elemento al que lleva «Completar». null = no hay campo del panel que lo corrija.
export function anchorFor({ section, field, source }: Location, path: string): string | null {
  const norm = path.replace(/\[\d+\]/g, '[]')
  switch (section) {
    case 'negocio': {
      const button = field.startsWith('Botón principal') ? 'cta-primary' : field.startsWith('Botón secundario') ? 'cta-secondary' : null
      if (button) return `${button}-${norm.endsWith('.label') ? 'label' : 'href'}`
      return NEGOCIO[field.replace(/Sobre mí|Nosotros/, 'Quiénes somos')] ?? null
    }
    case 'redes':
      return field === 'Facebook' ? 'facebook' : 'instagram'
    case 'imagenes':
      if (norm.startsWith('gallery')) return 'gallery'
      if (norm.startsWith('about.')) return norm.endsWith('.alt') ? 'about_alt' : 'img-about'
      return norm.endsWith('.alt') ? 'hero_alt' : 'img-hero'
    case 'pagina': {
      const block = path.match(/^page\.blocks\[(\d+)\]/)
      if (block) return `block-${block[1]}`
      return norm === 'page.title' ? 'page-title' : 'page-slug'
    }
    case 'catalogo':
      if (source) return `item-${source.id}`
      return CATALOG_SETTINGS[field] ?? 'add-catalogo'
    default:
      return source ? `item-${source.id}` : `add-${section}`
  }
}

// Tarjeta de «Mi negocio» que contiene cada ancla, para el índice «En esta página».
const CARDS: Record<string, string[]> = {
  's-datos': ['business_name', 'specialty', 'profession', 'cv_url', 'tagline', 'description'],
  's-idioma': ['language'],
  's-inicio': ['hero_title', 'hero_subtitle', 'cta-primary-label', 'cta-primary-href', 'cta-secondary-label', 'cta-secondary-href'],
  's-nosotros': ['about_title', 'about_body', 'about-stats', 'about-highlights', 'about-education', 'about-experience'],
  's-contacto': ['phone', 'whatsapp', 'email', 'address', 'map_embed_url'],
  's-turnos': ['calcom_url'],
  's-paginas': ['pages'],
  's-horarios': ['hours-lunes'],
  's-titulos': ['section-titles'],
}

export function cardOf(anchor: string, restaurant: boolean): string | null {
  if (restaurant && ['address', 'map_embed_url', 'directions_url'].includes(anchor)) return 's-ubicacion'
  return Object.keys(CARDS).find((card) => CARDS[card].includes(anchor)) ?? null
}

// Lo que acompaña a «todavía no se ve»: sin saber qué falta no se afirma que se pueda publicar.
export type IssuesState = 'loading' | 'ok' | 'failed'

export function pendingDetail(state: IssuesState, count: number): { text: string | null; action: 'publish' | 'missing' | null } {
  if (state === 'loading') return { text: 'Comprobando si falta algo…', action: null }
  if (state === 'failed') return { text: null, action: 'publish' }
  if (!count) return { text: 'Cuando quieras, publicalo.', action: 'publish' }
  return { text: `${count === 1 ? 'Falta 1 dato' : `Faltan ${count} datos`} para poder publicar.`, action: 'missing' }
}

// Nombre del campo de un elemento de lista → id del control en su diálogo.
const DIALOG_FIELDS: Record<string, string> = {
  'Nombre del servicio': 'title', 'Ícono': 'svc-icon',
  'Nombre del cliente': 'author_name', 'Rol': 'role', 'Comentario': 'text', 'Estrellas': 'rating',
  'Nombre': 'prod-name', 'Identificador': 'prod-name', 'Precio': 'prod-price', 'Categoría': 'prod-cat', 'Enlace': 'prod-link',
  'Foto': 'prod-image', 'Foto del plato': 'prod-image', 'Texto alternativo de la foto': 'prod-alt', 'Destacado': 'prod-featured',
}
// «Descripción» se llama igual en servicios y en el catálogo.
export const dialogFieldFor = (field: string, section?: Location['section']): string | null =>
  field === 'Descripción' ? (section === 'servicios' ? 'desc' : 'prod-desc') : DIALOG_FIELDS[field] ?? null
