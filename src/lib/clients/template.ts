// Templates que el alta ofrece hoy (restaurante todavía no). Validación pura, sin dependencias.
export const OFFERED_TEMPLATES = ['landing', 'portfolio', 'profesional'] as const
export type OfferedTemplate = (typeof OFFERED_TEMPLATES)[number]

export const TEMPLATE_LABEL: Record<OfferedTemplate, string> = { landing: 'Landing', portfolio: 'Portfolio', profesional: 'Profesional' }

// Sin valor → 'landing'. Cualquier otro que no sea de la lista → null.
export function parseTemplate(raw: unknown): OfferedTemplate | null {
  if (raw === undefined || raw === null || raw === '') return 'landing'
  return OFFERED_TEMPLATES.find((t) => t === raw) ?? null
}
