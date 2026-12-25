// Misma lectura que src/lib/clients/server-deps.ts (que no se puede importar desde Node por `server-only`).
import { deployInfo } from '../../../src/lib/clients/onboarding.ts'

export function makeDeployReader(admin) {
  return {
    async one(siteId) {
      const { data, error } = await admin.from('site_deploy').select('github_repo, vercel_project_id, deploy_hook').eq('site_id', siteId).maybeSingle()
      if (error) throw new Error(error.message)
      return deployInfo(data)
    },
    async all() {
      const { data, error } = await admin.from('site_deploy').select('site_id, github_repo, vercel_project_id, deploy_hook')
      if (error) throw new Error(error.message)
      return new Map(data.map((d) => [d.site_id, deployInfo(d)]))
    },
  }
}
