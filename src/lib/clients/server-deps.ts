import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { deployInfo, type DeployReader } from './onboarding'

// Único lugar de la lista y del borrado de clientes que toca `site_deploy` (solo de servidor). Del enlace de despliegue
// solo sale si existe (`deployInfo`), nunca la URL; no lee los datos publicados. Falla con una excepción si la base falla.
export function makeDeployReader(admin: SupabaseClient): DeployReader {
  return {
    async one(siteId) {
      const { data, error } = await admin.from('site_deploy').select('github_repo, vercel_project_id, deploy_hook').eq('site_id', siteId).maybeSingle()
      if (error) throw new Error(error.message)
      return deployInfo(data)
    },
    async all() {
      const { data, error } = await admin.from('site_deploy').select('site_id, github_repo, vercel_project_id, deploy_hook')
      if (error) throw new Error(error.message)
      return new Map((data ?? []).map((d) => [d.site_id as string, deployInfo(d)]))
    },
  }
}
