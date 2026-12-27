import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'
import { VALIDATORS } from '@/lib/contract/vendor'
import { createGithub } from '@/lib/publish/github'
import { createVercel, triggerDeploy } from '@/lib/publish/vercel'
import type { Deps, DeployRow } from '@/lib/publish/publish'
import { wantsPrivateRepos, type WebDeps, type WebRow } from '@/lib/clients/web'
import { tablesFor, type SiteRows } from '@/lib/publish/build-site-data'

// Único lugar que lee los tokens (GITHUB_TOKEN, VERCEL_TOKEN) y toca `site_deploy` con la clave de servidor.
// Si falta un token, falla recién al usarlo con un error `MissingCredentials` (el flujo lo traduce a un mensaje claro).
function need(name: string): string {
  const value = process.env[name]
  if (!value) {
    const error = new Error(`Falta ${name} en el entorno del servidor`)
    error.name = 'MissingCredentials'
    throw error
  }
  return value
}
const throwOn = (error: { message: string } | null) => { if (error) throw new Error(error.message) }

// Organización donde viven los templates y las webs de los clientes.
const GITHUB_ORG = 'Pylar-Labs'
const githubClient = () => createGithub({ token: need('GITHUB_TOKEN') })
const vercelClient = () => createVercel({ token: need('VERCEL_TOKEN'), teamId: process.env.VERCEL_TEAM_ID || undefined })

// `userClient`: la sesión del usuario (las reglas de acceso por sitio aplican a lo que se lee para publicar).
export function makeDeps(userClient: SupabaseClient): Deps {
  const admin = createAdminClient()
  const deploy = () => admin.from('site_deploy')
  const github = githubClient
  const vercel = vercelClient

  return {
    now: () => Date.now(),
    schemaVersion: VALIDATORS.landing.SCHEMA_VERSION,
    validate: (data) => VALIDATORS.landing.validateSite(data),
    byTemplate: Object.fromEntries(
      Object.entries(VALIDATORS).map(([t, v]) => [t, { schemaVersion: v.SCHEMA_VERSION, validate: (data: unknown) => v.validateSite(data) }])
    ),

    async ensureRow(siteId) {
      const { error } = await deploy().upsert({ site_id: siteId }, { onConflict: 'site_id', ignoreDuplicates: true })
      if (error?.code === '23503') { // clave foránea: el sitio no tiene configuración
        const noConfig = new Error('El sitio no tiene configuración')
        noConfig.name = 'NoConfig'
        throw noConfig
      }
      throwOn(error)
    },
    // Un único UPDATE condicionado: entra solo si no hay una publicación en curso (o la anterior ya venció o perdió su hora).
    async acquire(siteId, nowIso, cutoffIso) {
      const before = await deploy().select('*').eq('site_id', siteId).maybeSingle()
      throwOn(before.error)
      const { data, error } = await deploy()
        .update({ status: 'publishing', locked_at: nowIso, updated_at: nowIso })
        .eq('site_id', siteId)
        .or(`status.neq.publishing,locked_at.is.null,locked_at.lt.${cutoffIso}`)
        .select('*')
      throwOn(error)
      if (!data?.length) return null
      return { prev: before.data as DeployRow, row: data[0] as DeployRow }
    },
    async restore(siteId, prev) {
      // Nunca se restaura «en curso»: sin hora de bloqueo quedaría trabado.
      const status = prev.status === 'publishing' ? 'idle' : prev.status
      throwOn((await deploy().update({ status, locked_at: null, updated_at: new Date().toISOString() }).eq('site_id', siteId)).error)
    },
    async update(siteId, patch, when) {
      let query = deploy().update({ ...patch, updated_at: new Date().toISOString() }).eq('site_id', siteId)
      for (const [column, value] of Object.entries(when ?? {})) query = value === null ? query.is(column, null) : query.eq(column, value)
      throwOn((await query).error)
    },
    async saveVersion(siteId, patch) {
      throwOn((await deploy().update({ ...patch, updated_at: new Date().toISOString() }).eq('site_id', siteId)).error)
    },
    async getRow(siteId) {
      const { data, error } = await deploy().select('*').eq('site_id', siteId).maybeSingle()
      throwOn(error)
      return (data as DeployRow | null) ?? null
    },

    async loadRows(siteId): Promise<SiteRows | null> {
      const config = await userClient.from('site_config').select('*').eq('site_id', siteId).maybeSingle()
      throwOn(config.error)
      if (!config.data) return null
      // Cada template lee solo lo que usa (portfolio sin servicios ni testimonios; restaurante con galería).
      const tables = tablesFor(config.data.template)
      const [a, b, c] = await Promise.all(
        tables.map((table) => userClient.from(table).select('*').eq('site_id', siteId))
      )
      const got = Object.fromEntries(tables.map((t, i) => [t, [a, b, c][i]]))
      for (const r of Object.values(got)) throwOn(r.error)
      const rowsOf = (t: string) => got[t]?.data ?? []
      return { config: config.data, services: rowsOf('services'), products: rowsOf('products'), testimonials: rowsOf('testimonials'), gallery: rowsOf('gallery') } as SiteRows
    },

    github: {
      readSchemaVersion: (repo, branch) => github().readSchemaVersion(repo, branch),
      writeData: (repo, branch, content, message) => github().writeData(repo, branch, content, message),
    },
    vercel: {
      latestDeployment: (projectId, opts) => vercel().latestDeployment(projectId, opts),
      trigger: (hook) => triggerDeploy(hook),
      productionUrl: (projectId) => vercel().productionUrl(projectId),
    },
  }
}

// Creación de la web de un cliente (alta-automatica). Solo para la agencia: quien llama ya comprobó `requireAdmin()`.
export function makeWebDeps(): WebDeps {
  const admin = createAdminClient()
  const deploy = () => admin.from('site_deploy')
  return {
    org: GITHUB_ORG,
    isPrivate: wantsPrivateRepos(process.env.SITE_REPOS_PRIVATE),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    async loadSite(siteId) {
      const { data, error } = await admin.from('site_config').select('business_name, template').eq('site_id', siteId).maybeSingle()
      throwOn(error)
      return data ? { businessName: data.business_name ?? '', template: data.template } : null
    },
    async ensureRow(siteId) {
      throwOn((await deploy().upsert({ site_id: siteId }, { onConflict: 'site_id', ignoreDuplicates: true })).error)
    },
    async getRow(siteId) {
      const { data, error } = await deploy().select('github_repo, github_branch, vercel_project_id, deploy_hook').eq('site_id', siteId).maybeSingle()
      throwOn(error)
      return (data as WebRow | null) ?? null
    },
    async save(siteId, patch) {
      const { error } = await deploy()
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('site_id', siteId)
        .is(Object.keys(patch)[0], null)
      throwOn(error)
    },
    async saveBranch(siteId, branch) {
      const { error } = await deploy()
        .update({ github_branch: branch, updated_at: new Date().toISOString() })
        .eq('site_id', siteId)
        .eq('github_branch', 'main')
      throwOn(error)
    },
    github: {
      getRepo: (repo) => githubClient().getRepo(repo),
      generateRepo: (template, owner, name, isPrivate) => githubClient().generateRepo(template, owner, name, isPrivate),
      hasCommits: (repo, branch) => githubClient().hasCommits(repo, branch),
    },
    vercel: {
      getProject: (idOrName) => vercelClient().getProject(idOrName),
      createProject: (name, repo) => vercelClient().createProject(name, repo),
      createDeployHook: (projectId, name, ref) => vercelClient().createDeployHook(projectId, name, ref),
      hasDeployment: (projectId) => vercelClient().hasDeployment(projectId),
      trigger: (hook) => triggerDeploy(hook),
    },
  }
}
