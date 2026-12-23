// Templates que el alta ofrece y planes de cada uno. Validación pura, sin dependencias.
export const OFFERED_TEMPLATES = ['landing', 'portfolio', 'profesional', 'restaurante'] as const
export type OfferedTemplate = (typeof OFFERED_TEMPLATES)[number]

export const TEMPLATE_LABEL: Record<OfferedTemplate, string> = { landing: 'Landing', portfolio: 'Portfolio', profesional: 'Profesional', restaurante: 'Restaurante' }

const PLANS = ['esencial', 'catalogo', 'negocio'] as const
export type Plan = (typeof PLANS)[number]
export const PLAN_LABEL: Record<Plan, string> = { esencial: 'Esencial', catalogo: 'Catálogo', negocio: 'Negocio+' }
export const DEFAULT_PLAN: Plan = 'catalogo'
// Restaurante y portfolio no tienen Esencial.
export const plansFor = (template: string): readonly Plan[] => (template === 'restaurante' || template === 'portfolio' ? PLANS.slice(1) : PLANS)

// Productos ACTIVOS que admite cada plan (Notion «Planes y precios»). Sin plan no hay tope.
export const PLAN_LIMIT: Record<keyof typeof PLAN_LABEL, number> = { esencial: 0, catalogo: 20, negocio: 50 }

// Cómo se llaman los productos del catálogo en cada template: [singular, plural].
export const itemWords = (template: string | null | undefined): [string, string] =>
  template === 'restaurante' ? ['plato', 'platos'] : template === 'portfolio' ? ['proyecto', 'proyectos'] : ['producto', 'productos']

// Mensaje de bloqueo si `active` se pasa del tope del plan; null si entra.
export function planLimitMessage(plan: keyof typeof PLAN_LABEL | null | undefined, template: string | null | undefined, active: number): string | null {
  if (!plan || !(active > PLAN_LIMIT[plan])) return null
  const limit = PLAN_LIMIT[plan]
  const [one, many] = itemWords(template)
  const upgrade = ' o pedile a la agencia pasar de plan'
  if (limit === 0) {
    return `Tu plan ${PLAN_LABEL[plan]} no incluye ${many} y tenés ${active} ${active === 1 ? `${one} activo. Desactivalo` : `${many} activos. Desactivalos`}${upgrade}.`
  }
  // Negocio+ es el plan más alto: no hay a cuál pasar.
  return `Tu plan ${PLAN_LABEL[plan]} permite hasta ${limit} ${many} activos y tenés ${active}. Desactivá ${active - limit}${plan === 'negocio' ? '' : upgrade}.`
}

// Sin valor → 'landing'. Cualquier otro que no sea de la lista → null.
export function parseTemplate(raw: unknown): OfferedTemplate | null {
  if (raw === undefined || raw === null || raw === '') return 'landing'
  return OFFERED_TEMPLATES.find((t) => t === raw) ?? null
}

// Sin valor → restaurante 'catalogo'; los demás `undefined` (no se guarda). Uno que el template no ofrece → null.
export function parsePlan(template: string, raw: unknown): Plan | null | undefined {
  if (raw === undefined || raw === null || raw === '') return template === 'restaurante' ? DEFAULT_PLAN : undefined
  return plansFor(template).find((p) => p === raw) ?? null
}
