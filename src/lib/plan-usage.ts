// Contador de productos activos respecto del plan (S3). Módulo puro: se prueba con `node --test`.
import { PLAN_LABEL, PLAN_LIMIT, itemWords, type Plan } from './clients/template.ts'

// null = sin plan: no se muestra nada.
export function planUsage(plan: Plan | null | undefined, template: string | null | undefined, active: number): { text: string; over: boolean } | null {
  if (!plan) return null
  const limit = PLAN_LIMIT[plan]
  const [one, many] = itemWords(template)
  const over = active > limit
  if (limit === 0) return { text: `${active} ${active === 1 ? `${one} activo` : `${many} activos`}: tu plan ${PLAN_LABEL[plan]} no incluye ${many}`, over }
  return { text: `${active} de ${limit} ${many} activos${over ? `: ${active - limit} más de lo que permite tu plan` : ''}`, over }
}
