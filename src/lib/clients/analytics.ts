// Identificadores de analítica de un cliente (seo-y-analitica S10). Recibe el cliente de administración (clave de
// servidor) para poder probarlo desde Node. Solo debe usarse en el servidor.
import type { SupabaseClient } from '@supabase/supabase-js'
import { validId } from './delete.ts'
import { parseAnalytics } from './template.ts'

export type SetAnalyticsResult =
  | { status: 'saved'; ga4Id: string | null; metaPixelId: string | null }
  | { status: 'invalid' | 'not_found' | 'failed'; message: string }

const FAILED: SetAnalyticsResult = { status: 'failed', message: 'No se pudo guardar la analítica. Intentá de nuevo.' }

export async function setAnalytics(admin: SupabaseClient, siteId: unknown, ga4: unknown, pixel: unknown): Promise<SetAnalyticsResult> {
  if (typeof siteId !== 'string' || !validId(siteId)) return { status: 'invalid', message: 'El cliente indicado no es válido.' }
  const parsed = parseAnalytics(ga4, pixel)
  if (!parsed.ok) return { status: 'invalid', message: parsed.message }
  try {
    const { data, error } = await admin.from('site_config').update(parsed.values).eq('site_id', siteId).select('site_id')
    if (error) return FAILED
    if (!data?.length) return { status: 'not_found', message: 'Ese cliente ya no existe.' }
    return { status: 'saved', ga4Id: parsed.values.ga4_id, metaPixelId: parsed.values.meta_pixel_id }
  } catch {
    return FAILED
  }
}
