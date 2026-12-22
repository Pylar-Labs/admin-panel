// Secciones del panel que usa la web de cada template (S4). Módulo puro: se prueba con `node --test`.
export type SectionId = 'negocio' | 'imagenes' | 'servicios' | 'catalogo' | 'testimonios' | 'redes' | 'publicar' | 'cuenta'

const ALL: SectionId[] = ['negocio', 'imagenes', 'servicios', 'catalogo', 'testimonios', 'redes', 'publicar', 'cuenta']
const UNUSED: Record<string, SectionId[]> = { portfolio: ['servicios', 'testimonios'] }

// Templates cuyo contrato no tiene logo ni galería: solo la imagen principal, y esa sí se publica.
export const mainImageOnly = (template: string | null | undefined) => template === 'portfolio' || template === 'profesional'

// Menú mientras no se sabe el template: lo común a todos. Catálogo queda fuera porque su rótulo depende del template.
export const COMMON_SECTIONS: SectionId[] = ALL.filter((s) => s !== 'catalogo' && !Object.values(UNUSED).some((hidden) => hidden.includes(s)))

// Template ausente o desconocido = landing (los sitios existentes no tienen la columna todavía).
export const sectionsFor = (template: string | null | undefined): SectionId[] => {
  const hidden = template && Object.hasOwn(UNUSED, template) ? UNUSED[template] : []
  return ALL.filter((s) => !hidden.includes(s))
}
