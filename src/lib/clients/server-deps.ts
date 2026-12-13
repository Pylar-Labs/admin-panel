import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { DeployReader } from './onboarding'

// Único lugar de la lista y del borrado de clientes que toca `site_deploy` (solo de servidor). Lee SOLO el repositorio
// y el id del proyecto: nunca el enlace de despliegue ni los datos publicados. Falla con una excepción si la base falla.
export function makeDeployReader(admin: SupabaseClient): DeployReader {
  const info = (d: { github_repo: string | null; vercel_project_id: string | null } | null) => ({
    repo: d?.github_repo ?? null,
    projectId: d?.vercel_project_id ?? null,
  })
  return {
    async one(siteId) {
      const { data, error } = await admin.from('site_deploy').select('github_repo, vercel_project_id').eq('site_id', siteId).maybeSingle()
      if (error) throw new Error(error.message)
      return info(data)
    },
    async all() {
      const { data, error } = await admin.from('site_deploy').select('site_id, github_repo, vercel_project_id')
      if (error) throw new Error(error.message)
      return new Map((data ?? []).map((d) => [d.site_id as string, info(d)]))
    },
  }
}
