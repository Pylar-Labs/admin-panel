// Misma lectura que src/lib/clients/server-deps.ts (que no se puede importar desde Node por `server-only`).
export function makeDeployReader(admin) {
  const info = (d) => ({ repo: d?.github_repo ?? null, projectId: d?.vercel_project_id ?? null })
  return {
    async one(siteId) {
      const { data, error } = await admin.from('site_deploy').select('github_repo, vercel_project_id').eq('site_id', siteId).maybeSingle()
      if (error) throw new Error(error.message)
      return info(data)
    },
    async all() {
      const { data, error } = await admin.from('site_deploy').select('site_id, github_repo, vercel_project_id')
      if (error) throw new Error(error.message)
      return new Map(data.map((d) => [d.site_id, info(d)]))
    },
  }
}
