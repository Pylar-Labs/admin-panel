// Secciones del panel que usa la web de cada template (S4). Módulo puro: se prueba con `node --test`.
export type SectionId = 'negocio' | 'imagenes' | 'servicios' | 'catalogo' | 'pagina' | 'testimonios' | 'redes' | 'publicar' | 'cuenta'

const ALL: SectionId[] = ['negocio', 'imagenes', 'servicios', 'catalogo', 'testimonios', 'redes', 'publicar', 'cuenta']
const UNUSED: Record<string, SectionId[]> = { portfolio: ['servicios', 'testimonios'], restaurante: ['servicios', 'testimonios'] }

// Templates cuyo contrato no tiene logo ni galería: solo la imagen principal, y esa sí se publica.
export const mainImageOnly = (template: string | null | undefined) => template === 'portfolio' || template === 'profesional'

// Menú mientras no se sabe el template: lo común a todos. Catálogo queda fuera porque su rótulo depende del template.
export const COMMON_SECTIONS: SectionId[] = ALL.filter((s) => s !== 'catalogo' && !Object.values(UNUSED).some((hidden) => hidden.includes(s)))

// Template ausente o desconocido = landing (los sitios existentes no tienen la columna todavía).
export const sectionsFor = (template: string | null | undefined, plan?: string | null, hasActiveProducts = true): SectionId[] => {
  const hidden = template && Object.hasOwn(UNUSED, template) ? UNUSED[template] : []
  // Esencial no incluye catálogo, pero con productos activos de antes se muestra para poder desactivarlos.
  const shown = ALL.filter((s) => !hidden.includes(s) && !(s === 'catalogo' && plan === 'esencial' && !hasActiveProducts))
  // La «Página propia» es de Negocio+ y va después del menú.
  if (template === 'restaurante' && plan === 'negocio') shown.splice(shown.indexOf('catalogo') + 1, 0, 'pagina')
  return shown
}
