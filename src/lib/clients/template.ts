// Templates que el alta ofrece hoy (profesional y restaurante todavía no). Validación pura, sin dependencias.
export const OFFERED_TEMPLATES = ['landing', 'portfolio'] as const
export type OfferedTemplate = (typeof OFFERED_TEMPLATES)[number]

export const TEMPLATE_LABEL: Record<OfferedTemplate, string> = { landing: 'Landing', portfolio: 'Portfolio' }

// Sin valor → 'landing'. Cualquier otro que no sea de la lista → null.
export function parseTemplate(raw: unknown): OfferedTemplate | null {
  if (raw === undefined || raw === null || raw === '') return 'landing'
  return OFFERED_TEMPLATES.find((t) => t === raw) ?? null
}
