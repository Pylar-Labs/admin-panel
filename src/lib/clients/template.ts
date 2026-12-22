// Templates que el alta ofrece y plan de los restaurantes. Validación pura, sin dependencias.
export const OFFERED_TEMPLATES = ['landing', 'portfolio', 'profesional', 'restaurante'] as const
export type OfferedTemplate = (typeof OFFERED_TEMPLATES)[number]

export const TEMPLATE_LABEL: Record<OfferedTemplate, string> = { landing: 'Landing', portfolio: 'Portfolio', profesional: 'Profesional', restaurante: 'Restaurante' }

// Planes que se eligen en el alta de un restaurante; el primero es el de por defecto.
export const OFFERED_PLANS = ['catalogo', 'negocio'] as const
export type OfferedPlan = (typeof OFFERED_PLANS)[number]
export const PLAN_LABEL: Record<OfferedPlan | 'esencial', string> = { esencial: 'Esencial', catalogo: 'Catálogo', negocio: 'Negocio+' }

// Sin valor → 'landing'. Cualquier otro que no sea de la lista → null.
export function parseTemplate(raw: unknown): OfferedTemplate | null {
  if (raw === undefined || raw === null || raw === '') return 'landing'
  return OFFERED_TEMPLATES.find((t) => t === raw) ?? null
}

// Solo restaurante tiene plan: en otro template `undefined` (no se guarda). Sin valor → 'catalogo'; otro → null.
export function parsePlan(template: string, raw: unknown): OfferedPlan | null | undefined {
  if (template !== 'restaurante') return undefined
  if (raw === undefined || raw === null || raw === '') return 'catalogo'
  return OFFERED_PLANS.find((p) => p === raw) ?? null
}
