// Cambio de plan de un cliente (limites-por-plan S5). Recibe el cliente de administración (clave de servidor) para
// poder probarlo desde Node. Solo debe usarse en el servidor.
import type { SupabaseClient } from '@supabase/supabase-js'
import { validId } from './delete.ts'
import { parseTemplate, plansFor, type Plan } from './template.ts'

export type ChangePlanResult =
  | { status: 'changed'; plan: Plan }
  | { status: 'invalid' | 'not_found' | 'failed'; message: string }

const NOT_FOUND: ChangePlanResult = { status: 'not_found', message: 'Ese cliente ya no existe.' }
const FAILED: ChangePlanResult = { status: 'failed', message: 'No se pudo cambiar el plan. Intentá de nuevo.' }

export async function changePlan(admin: SupabaseClient, siteId: unknown, plan: unknown): Promise<ChangePlanResult> {
  if (typeof siteId !== 'string' || !validId(siteId)) return { status: 'invalid', message: 'El cliente indicado no es válido.' }
  try {
    // El template sale de la base, nunca de la llamada.
    const { data, error } = await admin.from('site_config').select('template').eq('site_id', siteId).maybeSingle()
    if (error) return FAILED
    if (!data) return NOT_FOUND
    const template = parseTemplate(data.template)
    const next = template && plansFor(template).find((p) => p === plan)
    if (!next) return { status: 'invalid', message: 'El plan elegido no es válido para el template de este cliente.' }
    const update = await admin.from('site_config').update({ plan: next }).eq('site_id', siteId).select('site_id')
    if (update.error) return FAILED
    return update.data?.length ? { status: 'changed', plan: next } : NOT_FOUND
  } catch {
    return FAILED
  }
}
