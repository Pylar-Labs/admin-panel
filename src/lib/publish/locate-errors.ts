// Liga cada error del contrato con la sección y el campo del panel donde se corrige (spec 002, RF-2 y RF-12).
// Módulo puro (sin imports relativos ni `enum`). Las reglas entre campos se ligan a TODOS los campos implicados.
export type Section = 'negocio' | 'servicios' | 'catalogo' | 'testimonios' | 'imagenes' | 'redes' | 'pagina'
export type ContractError = { path: string; code: string; message: string; expected?: string[] }
export type Source = { table: 'services' | 'products' | 'testimonials'; id: string }
export type Location = { section: Section; field: string; item?: string; source?: Source }
export type LocatedError = { path: string; code: string; message: string; locations: Location[] }

export const SECTION_LABELS: Record<Section, string> = {
  negocio: 'Mi negocio', servicios: 'Servicios', catalogo: 'Catálogo', testimonios: 'Testimonios', imagenes: 'Imágenes', redes: 'Redes sociales', pagina: 'Página propia',
}

// El catálogo cambia de nombre según el template.
const CATALOG_LABELS: Record<string, string> = { portfolio: 'Proyectos', restaurante: 'Menú' }
export const sectionLabel = (section: Section, template?: string | null) =>
  (section === 'catalogo' && template && CATALOG_LABELS[template]) || SECTION_LABELS[section]

// Destinos internos que puede elegir un botón del inicio. Portfolio y profesional: exactamente los que admite su contrato.
const ANCHORS: [string, string][] = [
  ['#inicio', 'Inicio'],
  ['#nosotros', 'Quiénes somos'],
  ['#servicios', 'Servicios'],
  ['#contacto', 'Contacto'],
  ['#productos', 'Productos (si cargaste productos)'],
  ['#testimonios', 'Testimonios (si cargaste testimonios)'],
]
const PORTFOLIO_ANCHORS: [string, string][] = [['#inicio', 'Inicio'], ['#sobre-mi', 'Sobre mí'], ['#proyectos', 'Proyectos'], ['#contacto', 'Contacto']]
const PROFESSIONAL_ANCHORS: [string, string][] = [
  ['#inicio', 'Inicio'],
  ['#servicios', 'Servicios'],
  ['#sobre-mi', 'Sobre mí'],
  ['#productos', 'Productos (si cargaste productos)'],
  ['#testimonios', 'Testimonios (si cargaste testimonios)'],
  ['#contacto', 'Contacto'],
]
const RESTAURANT_ANCHORS: [string, string][] = [
  ['#inicio', 'Inicio'],
  ['#nosotros', 'Nosotros'],
  ['#menu', 'Menú'],
  ['#galeria', 'Galería (si cargaste fotos)'],
  ['#ubicacion', 'Ubicación y horarios (si cargaste la dirección o los horarios)'],
  ['#contacto', 'Contacto'],
]
export const anchorsFor = (template: string | null | undefined) =>
  template === 'portfolio' ? PORTFOLIO_ANCHORS : template === 'profesional' ? PROFESSIONAL_ANCHORS : template === 'restaurante' ? RESTAURANT_ANCHORS : ANCHORS

// Ruta sin índices (`products[2].price` → `products[].price`) → sección y campo del panel.
const N = 'negocio'
const FIELDS: Record<string, [Section, string]> = {
  language: [N, 'Idioma de la web'], name: [N, 'Nombre del negocio'], tagline: [N, 'Eslogan'], description: [N, 'Descripción'],
  hero: [N, 'Inicio de la web'], 'hero.headline': [N, 'Título principal'], 'hero.subheadline': [N, 'Subtítulo'],
  'hero.ctaPrimary': [N, 'Botón principal'], 'hero.ctaPrimary.label': [N, 'Botón principal'], 'hero.ctaPrimary.href': [N, 'Botón principal'],
  'hero.ctaSecondary': [N, 'Botón secundario'], 'hero.ctaSecondary.label': [N, 'Botón secundario'], 'hero.ctaSecondary.href': [N, 'Botón secundario'],
  about: [N, 'Quiénes somos'], 'about.title': [N, 'Título de «Quiénes somos»'], 'about.body': [N, 'Texto de «Quiénes somos»'],
  'about.stats': [N, 'Cifras de «Quiénes somos»'], 'about.stats[]': [N, 'Cifras de «Quiénes somos»'],
  'about.stats[].value': [N, 'Cifras de «Quiénes somos»'], 'about.stats[].label': [N, 'Cifras de «Quiénes somos»'],
  'about.highlights': [N, 'Destacados de «Quiénes somos»'], 'about.highlights[]': [N, 'Destacados de «Quiénes somos»'],
  contact: [N, 'Contacto'], 'contact.whatsapp': [N, 'WhatsApp'], 'contact.email': [N, 'Email de contacto'], 'contact.phone': [N, 'Teléfono'], 'contact.address': [N, 'Dirección'],
  social: ['redes', 'Redes sociales'], 'social.instagram': ['redes', 'Instagram'], 'social.facebook': ['redes', 'Facebook'],
  services: ['servicios', 'Lista de servicios'], 'services[]': ['servicios', 'Servicio'], 'services[].icon': ['servicios', 'Ícono'],
  'services[].title': ['servicios', 'Nombre del servicio'], 'services[].description': ['servicios', 'Descripción'],
  testimonials: ['testimonios', 'Lista de testimonios'], 'testimonials[]': ['testimonios', 'Testimonio'], 'testimonials[].name': ['testimonios', 'Nombre del cliente'],
  'testimonials[].role': ['testimonios', 'Rol'], 'testimonials[].text': ['testimonios', 'Comentario'], 'testimonials[].rating': ['testimonios', 'Estrellas'],
  products: ['catalogo', 'Lista de productos'], 'products[]': ['catalogo', 'Producto'], 'products[].id': ['catalogo', 'Identificador'],
  'products[].name': ['catalogo', 'Nombre'], 'products[].description': ['catalogo', 'Descripción'], 'products[].image': ['catalogo', 'Foto'],
  'products[].price': ['catalogo', 'Precio'], 'products[].category': ['catalogo', 'Categoría'],
  productGridConfig: ['catalogo', 'Ajustes del catálogo'], 'productGridConfig.showPrice': ['catalogo', 'Ajustes del catálogo'],
  'productGridConfig.currency': ['catalogo', 'Ajustes del catálogo'], 'productGridConfig.ctaLabel': ['catalogo', 'Ajustes del catálogo'],
  'productGridConfig.groupByCategory': ['catalogo', 'Ajustes del catálogo'],
}
// Portfolio: los mismos campos con sus nombres («proyecto») y los que solo él tiene.
const PORTFOLIO_FIELDS: typeof FIELDS = {
  ...FIELDS,
  profession: [N, 'Profesión'], cv: [N, 'Enlace al CV'], 'hero.image': ['imagenes', 'Imagen principal'],
  products: ['catalogo', 'Lista de proyectos'], 'products[]': ['catalogo', 'Proyecto'], 'products[].link': ['catalogo', 'Enlace'],
  ...Object.fromEntries(Object.entries(FIELDS).filter(([path]) => path.startsWith('productGridConfig')).map(([path]) => [path, ['catalogo', 'Ajustes de proyectos']])),
}
// Profesional: los de la landing y los que solo él tiene.
const PROFESSIONAL_FIELDS: typeof FIELDS = {
  ...FIELDS,
  // La sección «Quiénes somos» de la landing aquí se llama «Sobre mí».
  ...Object.fromEntries(Object.entries(FIELDS).filter(([path]) => path === 'about' || path.startsWith('about.')).map(([path, [section, field]]) => [path, [section, field.replace('Quiénes somos', 'Sobre mí')]])),
  specialty: [N, 'Especialidad'],
  'hero.photo': ['imagenes', 'Foto profesional'], 'hero.photo.src': ['imagenes', 'Foto profesional'], 'hero.photo.alt': ['imagenes', 'Texto alternativo de la foto'],
  'about.education': [N, 'Formación'], 'about.education[]': [N, 'Formación'], 'about.education[].title': [N, 'Formación'],
  'about.education[].place': [N, 'Formación'], 'about.education[].period': [N, 'Formación'],
  'about.experience': [N, 'Experiencia'], 'about.experience[]': [N, 'Experiencia'], 'about.experience[].title': [N, 'Experiencia'],
  'about.experience[].place': [N, 'Experiencia'], 'about.experience[].period': [N, 'Experiencia'],
  booking: [N, 'Enlace de turnos (Cal.com)'], 'booking.calcomUrl': [N, 'Enlace de turnos (Cal.com)'],
  pages: [N, 'Páginas propias'], 'pages.services': [N, 'Páginas propias'], 'pages.about': [N, 'Páginas propias'], 'pages.contact': [N, 'Páginas propias'],
}
// Restaurante: lo común de la landing (sin lo que su contrato no tiene) y su menú, horarios, ubicación, galería y página.
const DISH = 'menu.categories[].dishes[]'
const RESTAURANT_FIELDS: typeof FIELDS = {
  ...Object.fromEntries(Object.entries(FIELDS)
    .filter(([path]) => !/^(services|testimonials|products|productGridConfig|about\.stats|contact\.address)/.test(path))
    .map(([path, [section, field]]) => [path, [section, field.replace('Quiénes somos', 'Nosotros')]])),
  'hero.image': ['imagenes', 'Imagen principal'], 'hero.image.url': ['imagenes', 'Imagen principal'], 'hero.image.alt': ['imagenes', 'Texto alternativo de la imagen principal'],
  'about.image': ['imagenes', 'Foto de Nosotros'], 'about.image.url': ['imagenes', 'Foto de Nosotros'], 'about.image.alt': ['imagenes', 'Texto alternativo de la foto de Nosotros'],
  gallery: ['imagenes', 'Galería'], 'gallery[]': ['imagenes', 'Galería'], 'gallery[].url': ['imagenes', 'Foto de la galería'], 'gallery[].alt': ['imagenes', 'Texto alternativo de la foto'],
  menu: ['catalogo', 'Menú'], 'menu.categories': ['catalogo', 'Lista de categorías'], 'menu.categories[]': ['catalogo', 'Categoría'],
  'menu.categories[].name': ['catalogo', 'Categoría'], 'menu.categories[].dishes': ['catalogo', 'Categoría'],
  'menu.buttonMode': ['catalogo', 'Modo del botón de cada plato'], 'menu.ctaLabel': ['catalogo', 'Texto del botón'], 'menu.currency': ['catalogo', 'Moneda'],
  [DISH]: ['catalogo', 'Plato'], [`${DISH}.id`]: ['catalogo', 'Identificador'], [`${DISH}.name`]: ['catalogo', 'Nombre'],
  [`${DISH}.description`]: ['catalogo', 'Descripción'], [`${DISH}.price`]: ['catalogo', 'Precio'], [`${DISH}.featured`]: ['catalogo', 'Destacado'],
  [`${DISH}.image`]: ['catalogo', 'Foto del plato'], [`${DISH}.image.url`]: ['catalogo', 'Foto del plato'], [`${DISH}.image.alt`]: ['catalogo', 'Texto alternativo de la foto'],
  schedule: [N, 'Horarios de atención'], 'schedule[]': [N, 'Horarios de atención'], 'schedule[].day': [N, 'Horarios de atención'], 'schedule[].hours': [N, 'Horarios de atención'],
  location: [N, 'Ubicación'], 'location.address': [N, 'Dirección del local'], 'location.mapEmbedUrl': [N, 'Mapa de Google Maps'], 'location.directionsUrl': [N, 'Enlace de «Cómo llegar»'],
  plan: [N, 'Plan de la web'], page: ['pagina', 'Página propia'], 'page.slug': ['pagina', 'Dirección de la página'], 'page.title': ['pagina', 'Título de la página'],
  'page.blocks': ['pagina', 'Bloques de la página propia'], 'page.blocks[]': ['pagina', 'Bloques de la página propia'], 'page.blocks[].title': ['pagina', 'Título del bloque'],
  'page.blocks[].text': ['pagina', 'Texto del bloque'], 'page.blocks[].image': ['pagina', 'Foto del bloque'], 'page.blocks[].image.url': ['pagina', 'Foto del bloque'],
  'page.blocks[].image.alt': ['pagina', 'Texto alternativo de la foto del bloque'],
}
// Listas sin fila propia en una tabla a las que ligar: se nombra cuál es (el día del horario viene en el dato).
const NUMBERED: [RegExp, (i: number, data: Obj) => string][] = [
  [/^gallery\[(\d+)\]/, (i) => `Foto ${i + 1}`],
  [/^page\.blocks\[(\d+)\]/, (i) => `Bloque ${i + 1}`],
  [/^schedule\[(\d+)\]/, (i, data) => String((data.schedule as Obj[] | undefined)?.[i]?.day ?? `Fila ${i + 1}`)],
]
const SECTION_TITLES: [Section, string] = [N, 'Títulos de las secciones']
export const FIELDS_BY_TEMPLATE = { landing: FIELDS, portfolio: PORTFOLIO_FIELDS, profesional: PROFESSIONAL_FIELDS, restaurante: RESTAURANT_FIELDS }
const UNKNOWN_FIELD = 'Un dato de tu web'
const LISTS: Record<string, string> = { services: 'title', testimonials: 'name', products: 'name' }

type Obj = Record<string, unknown>
const asObj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {})
const listOf = (data: Obj, key: string): Obj[] => (Array.isArray(data[key]) ? (data[key] as unknown[]).map(asObj) : [])
const normCategory = (c: unknown) => (typeof c === 'string' ? c.trim().toLowerCase() : '')

export function locateErrors(errors: ContractError[], data: unknown, sources: Record<string, Source>, template?: string | null): LocatedError[] {
  const portfolio = template === 'portfolio'
  const restaurant = template === 'restaurante'
  const fields = portfolio ? PORTFOLIO_FIELDS : template === 'profesional' ? PROFESSIONAL_FIELDS : restaurant ? RESTAURANT_FIELDS : FIELDS
  const root = asObj(data)
  const products = listOf(root, 'products')
  const categories = listOf(asObj(root.menu), 'categories')
  const dishes = categories.flatMap((c, i) => listOf(c, 'dishes').map((dish, j) => ({ dish, i, j })))

  const dishField = (i: number, j: number, suffix: string): Location => {
    const [section, field] = fields[`${DISH}${suffix}`] ?? fields[DISH]
    const name = listOf(categories[i] ?? {}, 'dishes')[j]?.name
    const source = sources[`menu.categories[${i}].dishes[${j}]`]
    return { section, field, item: typeof name === 'string' && name ? name : `Plato ${j + 1}`, ...(source ? { source } : {}) }
  }
  // Un error de la categoría se corrige en cada uno de sus platos.
  const categoryFields = (i: number): Location[] =>
    dishes.filter((d) => d.i === i).map((d) => ({ ...dishField(d.i, d.j, ''), field: 'Categoría' }))
  const categoryName = (i: number) => String(categories[i]?.name ?? 'sin nombre')

  // Ubicación de un campo de un elemento de lista (con su nombre y la fila de origen).
  const itemField = (list: string, i: number, suffix: string): Location => {
    const [section, field] = fields[`${list}[]${suffix}`] ?? fields[`${list}[]`]
    const name = asObj(listOf(root, list)[i])[LISTS[list]]
    const source = sources[`${list}[${i}]`]
    return { section, field, item: typeof name === 'string' && name ? name : `Elemento ${i + 1}`, ...(source ? { source } : {}) }
  }
  const plain = (path: string): Location => {
    const norm = path.replace(/\[\d+\]/g, '[]')
    const item = path.match(/^(services|testimonials|products)\[(\d+)\](.*)$/)
    if (item && fields[`${item[1]}[]`]) return itemField(item[1], Number(item[2]), item[3].replace(/\[\d+\]/g, '[]'))
    const dish = restaurant && path.match(/^menu\.categories\[(\d+)\]\.dishes\[(\d+)\](.*)$/)
    if (dish) return dishField(Number(dish[1]), Number(dish[2]), dish[3])
    if (path.startsWith('sections')) return { section: SECTION_TITLES[0], field: SECTION_TITLES[1] }
    const hit = fields[norm] ?? fields[norm.replace(/\[\]$/, '')]
    const numbered = restaurant ? NUMBERED.find(([re]) => re.test(path)) : undefined
    const which = numbered ? { item: numbered[1](Number(path.match(numbered[0])?.[1]), root) } : {}
    return hit ? { section: hit[0], field: hit[1], ...which } : { section: N, field: UNKNOWN_FIELD }
  }
  // El validador (copiado del template) nombra rutas del contrato: el cliente lee el nombre del campo del panel.
  const label = (path: string) => plain(path).field.replaceAll('«', '“').replaceAll('»', '”')
  // Avisos propios de restaurante que nombran el plan, `page` o `featured`: se reescriben enteros.
  const REWRITTEN: Record<string, string> = {
    plan_requires_page: 'Tu plan Negocio+ necesita la «Página propia» completa.',
    page_requires_plan: 'La «Página propia» solo está disponible con el plan Negocio+.',
  }
  const friendly = (message: string) =>
    message
      .replace(' platos destacados (featured)', ' platos destacados')
      .replace(/(El campo|La lista) "([^"]+)"/g, (_, kind: string, path: string) =>
        `${kind} «${label(path).replace(/^Lista de (.)/, (_m, first: string) => first.toUpperCase())}»`)
      .replace(/(en|que exista) "(contact|about)"/g, (_, before: string, path: string) => `${before} «${label(path)}»`)
      .replace(/de products\[(\d+)\]/g, (_, i: string) => `de «${itemField('products', Number(i), '').item}»`)
      // Restaurante: lo que queda son referencias a otra categoría o plato; ya sin las rutas entre comillas.
      .replace(/ \(menu\.categories\[\d+\]\)/g, '')
      .replace(/menu\.categories\[(\d+)\]\.dishes\[(\d+)\]/g, (_, i: string, j: string) => `«${dishField(Number(i), Number(j), '').item}»`)
      .replace(/menu\.categories\[(\d+)\]/g, (_, i: string) => `«${categoryName(Number(i))}»`)
  const productLocations = (indexes: number[], suffix: string) => indexes.map((i) => itemField('products', i, suffix))

  return errors.map((e) => {
    // La analítica la carga la agencia: no hay campo del panel al que mandar al cliente.
    if (e.code === 'invalid_analytics_id' || /^analytics\b/.test(e.path)) {
      return { path: e.path, code: e.code, message: 'La analítica de tu web tiene un dato que no es válido. Avisá a la agencia: solo ella puede corregirlo.', locations: [] }
    }
    const index = Number(e.path.match(/^products\[(\d+)\]/)?.[1])
    let locations: Location[]
    switch (e.code) {
      case 'missing_contact_method':
        locations = [plain('contact.email'), plain('contact.phone')]
        break
      case 'duplicate_id': {
        if (restaurant) {
          const [, i, j] = e.path.match(/categories\[(\d+)\]\.dishes\[(\d+)\]/) ?? []
          const id = dishes.find((d) => d.i === Number(i) && d.j === Number(j))?.dish.id
          locations = dishes.filter((d) => d.dish.id === id).map((d) => dishField(d.i, d.j, '.id'))
          break
        }
        const id = products[index]?.id
        locations = productLocations(products.flatMap((p, i) => (p.id === id ? [i] : [])), '.id')
        break
      }
      case 'inconsistent_category': {
        const key = normCategory(products[index]?.category)
        locations = productLocations(products.flatMap((p, i) => (normCategory(p.category) === key ? [i] : [])), '.category')
        break
      }
      case 'too_many_categories':
        locations = productLocations(products.flatMap((p, i) => (normCategory(p.category) ? [i] : [])), '.category')
        break
      case 'unknown_anchor': {
        const href = asObj(asObj(root.hero)[e.path.split('.')[1]]).href
        if (restaurant) {
          const missing = href === '#galeria' ? plain('gallery') : href === '#ubicacion' ? plain('location') : null
          locations = [plain(e.path), ...(missing ? [missing] : [])]
          break
        }
        // En portfolio solo «#proyectos» depende de otra sección; el resto se corrige en el propio botón.
        const target = href === (portfolio ? '#proyectos' : '#productos') ? plain('products') : !portfolio && href === '#testimonios' ? plain('testimonials') : null
        locations = [plain(e.path), ...(target ? [{ section: target.section, field: target.section !== 'catalogo' ? 'Testimonios' : portfolio ? 'Proyectos' : 'Productos' }] : [])]
        break
      }
      case 'required':
        // La página de Sobre mí exige contenido: se corrige desactivándola o completando la sección.
        locations = e.path === 'pages.about' ? [plain(e.path), plain('about')] : [plain(e.path)]
        break
      case 'too_many_featured':
        locations = [plain(e.path), ...dishes.filter((d) => d.dish.featured === true).map((d) => dishField(d.i, d.j, '.featured'))]
        break
      default:
        locations = [plain(e.path)]
    }
    // Un error de una categoría de restaurante (incluido el plato sin categoría) se liga a sus platos.
    const category = restaurant && e.path.match(/^menu\.categories\[(\d+)\](\.name)?$/)
    if (category) locations = categoryFields(Number(category[1]))
    if (!locations.length) locations = [plain(e.path)]
    return { path: e.path, code: e.code, message: REWRITTEN[e.code] ?? friendly(e.message), locations }
  })
}

// Los problemas que se corrigen en una sección (un error con varias ubicaciones aparece en todas).
export const errorsForSection = (located: LocatedError[], section: Section) =>
  located.filter((e) => e.locations.some((l) => l.section === section))
