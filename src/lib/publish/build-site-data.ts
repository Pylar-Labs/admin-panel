// Convierte lo guardado en el panel al archivo de datos del contrato (spec 002, RF-3 y RF-4).
// Módulo puro (sin imports relativos ni `enum`: se prueba con `node --test`). NO corrige nada: un dato inválido llega
// tal cual al validador. Solo excluye inactivos, ordena, renombra y omite lo que el contrato no admite.
import type { SiteConfig, Service, Product, Testimonial, Credential, GalleryImage } from '@/types/database'

export type SiteRows = {
  config: SiteConfig
  services: Service[]
  products: Product[]
  testimonials: Testimonial[]
  gallery?: GalleryImage[] // solo la usa restaurante
}

// Tablas que se leen para publicar cada template, además de la configuración.
export const tablesFor = (template: string | null | undefined): ('services' | 'products' | 'testimonials' | 'gallery')[] =>
  template === 'portfolio' ? ['products'] : template === 'restaurante' ? ['products', 'gallery'] : ['services', 'products', 'testimonials']
export type Source = { table: 'services' | 'products' | 'testimonials'; id: string }
type Obj = Record<string, unknown>

// null y '' son «ausente» (el panel guarda '' en campos que el cliente nunca tocó); un texto de solo espacios sí cuenta.
const present = (v: unknown) => v !== null && v !== undefined && v !== ''
function compact(obj: Obj): Obj | undefined {
  const out = Object.fromEntries(Object.entries(obj).filter(([, v]) => present(v)))
  return Object.keys(out).length ? out : undefined
}
const nonEmptyList = <T>(list: T[] | null | undefined) => (list && list.length ? list : undefined)
// Un elemento sin nada cargado queda `{}`: el validador pide su título.
const credentials = (list: Credential[] | null | undefined) =>
  nonEmptyList(list?.map((c) => compact({ title: c?.title, place: c?.place, period: c?.period }) ?? {}))

// La analítica es de Catálogo para arriba; con Esencial o sin plan se guarda pero no se publica.
export const allowsAnalytics = (plan: SiteConfig['plan'] | undefined) => plan === 'catalogo' || plan === 'negocio'
const analytics = ({ plan, ga4_id, meta_pixel_id }: SiteConfig) =>
  allowsAnalytics(plan) ? compact({ ga4Id: ga4_id, metaPixelId: meta_pixel_id }) : undefined

// Activos, por `order` (sin orden al final) y, si empatan, por id: el resultado no depende del orden en que llegan.
function ordered<T extends { id: string; order: number | null; active: boolean | null }>(rows: T[]): T[] {
  return rows
    .filter((r) => r.active === true)
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

// Despacha por `config.template`: ausente o nulo = landing (la base aún puede no tener la columna). El resto del archivo
// es igual; portfolio quita `services`/`testimonials`, y suma `profession`, `cv`, `hero.image` y `products[].link`;
// profesional suma `specialty` (columna `profession`), `hero.photo`, formación y experiencia, `booking` y `pages`.
// Restaurante tiene otra forma (menú, horarios, galería) y se arma aparte.
export function buildSiteData(rows: SiteRows): { data: Obj; sources: Record<string, Source> } {
  const { config, services, products, testimonials } = rows
  if (config.template === 'restaurante') return buildRestaurant(rows)
  const portfolio = config.template === 'portfolio'
  const professional = config.template === 'profesional'
  const sources: Record<string, Source> = {}
  const list = <T extends { id: string; order: number | null; active: boolean | null }>(
    table: Source['table'], path: string, rows: T[], map: (r: T) => Obj | undefined
  ) => {
    const kept = ordered(rows)
    kept.forEach((r, i) => { sources[`${path}[${i}]`] = { table, id: r.id } })
    return nonEmptyList(kept.map((r) => map(r) ?? {}))
  }

  const sections = Object.fromEntries(
    Object.entries(config.section_titles ?? {}).flatMap(([key, v]) => {
      if (portfolio && key !== 'products' && key !== 'contact') return [] // el contrato 1.0 solo admite estas dos
      const entry = compact({ title: v?.title, subtitle: v?.subtitle })
      return entry ? [[key, entry]] : []
    })
  )

  const data = compact({
    language: config.language,
    name: config.business_name,
    ...(portfolio ? { profession: config.profession } : {}),
    ...(professional ? {
      specialty: config.profession,
      booking: compact({ calcomUrl: config.calcom_url }),
      // Solo lo activado; cualquier otro valor llega al validador.
      pages: compact(Object.fromEntries(Object.entries(config.pages ?? {}).filter(([, v]) => v !== false))),
    } : {}),
    tagline: config.tagline,
    description: config.description,
    hero: compact({
      headline: config.hero_title,
      ...(portfolio ? { image: config.hero_image_url } : {}),
      subheadline: config.hero_subtitle,
      ...(professional && present(config.hero_image_url) ? { photo: compact({ src: config.hero_image_url, alt: config.hero_image_alt }) } : {}),
      ctaPrimary: compact({ label: config.hero_cta_primary_label, href: config.hero_cta_primary_href }),
      ctaSecondary: compact({ label: config.hero_cta_secondary_label, href: config.hero_cta_secondary_href }),
    }),
    about: compact({
      title: config.about_title,
      body: config.about_body,
      stats: nonEmptyList(config.about_stats),
      highlights: nonEmptyList(config.about_highlights),
      ...(professional ? { education: credentials(config.about_education), experience: credentials(config.about_experience) } : {}),
    }),
    contact: compact({ whatsapp: config.whatsapp, email: config.email, phone: config.phone, address: config.address }),
    social: compact({ instagram: config.instagram, facebook: config.facebook }),
    ...(portfolio ? { cv: config.cv_url } : {
      services: list('services', 'services', services, (s) => compact({ icon: s.icon, title: s.title, description: s.description })),
      testimonials: list('testimonials', 'testimonials', testimonials, (t) => compact({ name: t.author_name, role: t.role, text: t.text, rating: t.rating })),
    }),
    products: list('products', 'products', products, (p) =>
      compact({ id: p.slug, name: p.name, description: p.description, image: p.image_url, ...(portfolio ? { link: p.link } : {}), price: p.price, category: p.category })
    ),
    productGridConfig: compact({
      showPrice: config.show_prices,
      currency: config.currency,
      groupByCategory: config.group_by_category,
      ctaLabel: config.product_cta_label,
    }),
    sections: Object.keys(sections).length ? sections : undefined,
    analytics: analytics(config),
  })
  return { data: data ?? {}, sources }
}

// ── Restaurante ─────────────────────────────────────────────────────────────

const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const
const DAY_NAMES: Record<string, string[]> = {
  es: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  pt: ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
}
// Sin foto no se manda nada, aunque haya quedado un texto alternativo.
const photo = (url: unknown, alt: unknown) => (present(url) ? compact({ url, alt }) : undefined)

// Página libre de Negocio+: se guarda con la forma del contrato; solo se quita lo vacío.
function extraPage(page: SiteConfig['extra_page']) {
  if (!page) return undefined
  const blocks = Array.isArray(page.blocks)
    ? nonEmptyList(page.blocks.map((b) => compact({ title: b?.title, text: b?.text, image: photo(b?.image?.url, b?.image?.alt) }) ?? {}))
    : page.blocks
  return compact({ slug: page.slug, title: page.title, blocks })
}

// Los platos son los productos activos agrupados por su categoría; cada categoría va donde aparece su primer plato.
// Un plato sin categoría forma un grupo sin nombre: el validador lo pide en vez de perderse el plato.
function buildRestaurant({ config, products, gallery }: SiteRows): { data: Obj; sources: Record<string, Source> } {
  const groups = new Map<string, Product[]>()
  for (const p of ordered(products)) {
    const key = p.category ?? ''
    groups.set(key, [...(groups.get(key) ?? []), p])
  }
  const sources: Record<string, Source> = {}
  const categories = [...groups].map(([name, dishes], i) => compact({
    name,
    dishes: dishes.map((p, j) => {
      sources[`menu.categories[${i}].dishes[${j}]`] = { table: 'products', id: p.id }
      return compact({
        id: p.slug, name: p.name, description: p.description,
        price: config.show_prices === false ? undefined : p.price,
        image: photo(p.image_url, p.image_alt),
        featured: p.featured === true ? true : undefined,
      }) ?? {}
    }),
  }) as Obj)

  const dayNames = DAY_NAMES[config.language] ?? DAY_NAMES.es
  const sections = compact(Object.fromEntries((['menu', 'gallery', 'location', 'contact'] as const).map((key) => {
    const v = (config.section_titles as Record<string, { title?: string; subtitle?: string } | undefined> | null)?.[key]
    return [key, compact({ title: v?.title, subtitle: v?.subtitle })]
  })))
  const negocio = config.plan === 'negocio'

  const data = compact({
    language: config.language,
    plan: negocio ? 'negocio' : undefined,
    name: config.business_name,
    tagline: config.tagline,
    description: config.description,
    hero: compact({
      headline: config.hero_title,
      subheadline: config.hero_subtitle,
      image: photo(config.hero_image_url, config.hero_image_alt),
      ctaPrimary: compact({ label: config.hero_cta_primary_label, href: config.hero_cta_primary_href }),
      ctaSecondary: compact({ label: config.hero_cta_secondary_label, href: config.hero_cta_secondary_href }),
    }),
    about: compact({
      title: config.about_title,
      body: config.about_body,
      highlights: nonEmptyList(config.about_highlights),
      image: photo(config.about_image_url, config.about_image_alt),
    }),
    contact: compact({ whatsapp: config.whatsapp, email: config.email, phone: config.phone }),
    social: compact({ instagram: config.instagram, facebook: config.facebook }),
    menu: compact({
      currency: config.currency,
      buttonMode: config.menu_button_mode,
      ctaLabel: config.product_cta_label,
      categories: nonEmptyList(categories),
    }),
    schedule: nonEmptyList(DAYS.flatMap((day, i) => (present(config.hours?.[day]) ? [{ day: dayNames[i], hours: config.hours?.[day] }] : []))),
    location: compact({ address: config.address, mapEmbedUrl: config.map_embed_url, directionsUrl: config.directions_url }),
    gallery: nonEmptyList(ordered(gallery ?? []).map((g) => compact({ url: g.image_url, alt: g.caption }) ?? {})),
    page: negocio ? extraPage(config.extra_page) : undefined,
    sections,
    analytics: analytics(config),
  })
  return { data: data ?? {}, sources }
}
