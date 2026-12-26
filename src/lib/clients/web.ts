// Crea la web de un cliente (alta-automatica S1-S8): repositorio desde el template, proyecto de Vercel, enlace de
// despliegue y primer despliegue. Reintentable: el nombre del repositorio se reserva en `site_deploy` antes de generarlo
// y cada paso se guarda antes del siguiente. Dependencias inyectadas; el cableado vive en `publish/server-deps.ts`.
// Ningún mensaje, resultado ni registro lleva tokens, enlace de despliegue ni el cuerpo de una respuesta.
import type { createGithub } from '../publish/github.ts'
import type { createVercel } from '../publish/vercel.ts'
import { logFailure } from '../publish/log.ts'
import { validId } from './delete.ts'
import { parseTemplate } from './template.ts'

export type WebRow = { github_repo: string | null; github_branch: string; vercel_project_id: string | null; deploy_hook: string | null }
type Site = { businessName: string; template: string | null }

export type WebDeps = {
  org: string
  isPrivate: boolean
  sleep: (ms: number) => Promise<void>
  loadSite: (siteId: string) => Promise<Site | null>
  ensureRow: (siteId: string) => Promise<void>
  getRow: (siteId: string) => Promise<WebRow | null>
  // Solo escribe si la primera columna del cambio sigue vacía: lo ya cargado no se pisa.
  save: (siteId: string, patch: Partial<WebRow>) => Promise<void>
  // Solo pisa el valor por defecto de la columna (`main`): una rama cargada a mano se respeta.
  saveBranch: (siteId: string, branch: string) => Promise<void>
  github: Pick<ReturnType<typeof createGithub>, 'getRepo' | 'generateRepo' | 'hasCommits'>
  vercel: Pick<ReturnType<typeof createVercel>, 'getProject' | 'createProject' | 'createDeployHook' | 'hasDeployment'> & {
    trigger: (hook: string) => Promise<void>
  }
}

export type CreateWebResult =
  | { status: 'ready'; repo: string; projectId: string; hasHook: boolean; warning: string | null }
  | { status: 'retry' | 'invalid' | 'not_found' | 'failed'; message: string }

// Lo que esta web ya tiene creado, por si el cliente se elimina a mitad.
type Left = { repo?: string; project?: string }

const HOOK_NAME = 'panel'
const ATTEMPTS = 4
const WAIT_MS = 1500

const PREPARING = 'El repositorio todavía se está preparando. Reintentá en un minuto.'
const INCOMPLETE = 'Este cliente tiene datos de entrega cargados a mano e incompletos: cargá su proyecto de Vercel con el script (--project) y reintentá.'
const publicRepo = (repo: string) => `El repositorio «${repo}» es público y el servidor pide repositorios privados: hacelo privado en GitHub y reintentá.`
const DATA_ERROR = 'No se pudo leer o guardar los datos de la web. Reintentá.'
const STEPS = { data: 'web:datos', github: 'web:github', vercel: 'web:vercel' }
// [sin permiso, cualquier otro fallo] según con quién se estaba hablando.
const ERRORS = {
  data: [DATA_ERROR, DATA_ERROR],
  github: [
    'GitHub no dio permiso para crear la web. Hay que revisar el acceso de GitHub en el servidor.',
    'GitHub no pudo crear el repositorio. Reintentá.',
  ],
  vercel: [
    'Vercel no dio permiso para crear la web. Hay que revisar el acceso de Vercel en el servidor.',
    'Vercel no pudo crear el proyecto. Revisá que la app de Vercel en GitHub tenga acceso a los repositorios de la agencia y reintentá.',
  ],
}
const LATER = 'Se verá en línea con la primera publicación.'
const HOOK_DENIED = `La web quedó creada, pero sin enlace de despliegue: Vercel no dio permiso para crearlo. ${LATER}`
const HOOK_FAILED = `La web quedó creada, pero sin enlace de despliegue: no se pudo guardar o comprobar. ${LATER}`
const DEPLOY_DENIED = `La web quedó creada, pero Vercel no dio permiso para iniciar el primer despliegue. ${LATER}`
const DEPLOY_FAILED = `La web quedó creada, pero no se pudo comprobar o iniciar el primer despliegue. ${LATER}`

const same = (a: string | null | undefined, b: string) => a?.toLowerCase() === b.toLowerCase()
const denied = (e: unknown) => e instanceof Error && e.name === 'MissingCredentials'
const shortId = (siteId: string) => siteId.slice(0, 8).toLowerCase()

// Público solo sin valor o con `false`: ante un valor mal escrito, privado.
export const wantsPrivateRepos = (value: string | undefined) => !['', 'false'].includes((value ?? '').trim().toLowerCase())

export function webName(businessName: string, siteId: string): string {
  const slug = businessName
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 50)
    .replace(/-+$/, '')
  return ['web', slug, shortId(siteId)].filter(Boolean).join('-')
}

export async function createWeb(deps: WebDeps, siteId: unknown): Promise<CreateWebResult> {
  if (typeof siteId !== 'string' || !validId(siteId)) return { status: 'invalid', message: 'El cliente indicado no es válido.' }
  const left: Left = {}
  try {
    const site = await deps.loadSite(siteId)
    if (!site) return { status: 'not_found', message: 'Ese cliente ya no existe.' }
    const result = await build(deps, siteId, site, left)
    // Si la comprobación falla, vale el resultado obtenido.
    const gone = await deps.loadSite(siteId).then((s) => !s, () => false)
    if (!gone) return result
    const items = [left.repo && `repositorio ${left.repo}`, left.project && `proyecto de Vercel «${left.project}»`].filter(Boolean)
    const message = `El cliente se eliminó mientras se creaba la web. ${items.length ? `Quedaron por borrar a mano: ${items.join(' y ')}.` : 'No quedó nada por borrar a mano.'}`
    logFailure(STEPS.data, siteId, new Error(message))
    return { status: 'not_found', message }
  } catch (e) {
    logFailure(STEPS.data, siteId, e)
    return { status: 'failed', message: DATA_ERROR }
  }
}

async function build(deps: WebDeps, siteId: string, site: Site, left: Left): Promise<CreateWebResult> {
  const { org, github, vercel } = deps
  let service: keyof typeof ERRORS = 'data'

  const stop = (message: string, status: 'failed' | 'retry' = 'failed'): CreateWebResult => {
    logFailure(STEPS[service], siteId, new Error(message))
    return { status, message }
  }
  const readRow = async () => {
    service = 'data'
    const row = await deps.getRow(siteId)
    if (!row) throw new Error('sin fila de entrega')
    return row
  }
  const save = async (patch: Partial<WebRow>) => {
    service = 'data'
    await deps.save(siteId, patch)
    return readRow()
  }

  try {
    const template = parseTemplate(site.template)
    if (!template) return stop('El tipo de web de este cliente no es válido.')
    await deps.ensureRow(siteId)
    let row = await readRow()
    if (row.deploy_hook && !row.vercel_project_id) return stop(INCOMPLETE)
    const name = webName(site.businessName, siteId)
    const hadProject = row.vercel_project_id !== null

    if (!row.vercel_project_id) {
      service = 'github'
      const source = `${org}/template-${template}`
      type Info = NonNullable<Awaited<ReturnType<typeof github.getRepo>>>
      const refusal = (info: Info, ours: boolean) =>
        ours && !same(info.templateRepo, source)
          ? `Ya existe un repositorio llamado «${info.fullName}» que no salió de este template. No se tocó: revisalo en GitHub.`
          : deps.isPrivate && !info.isPrivate
            ? publicRepo(info.fullName)
            : null

      let info: Info | null = null
      if (!row.github_repo) {
        const full = `${org}/${name}`
        info = await github.getRepo(full)
        const no = info && refusal(info, true)
        if (no) return stop(no)
        // Reserva: el reintento usa este nombre aunque el negocio cambie de nombre.
        row = await save({ github_repo: info?.fullName ?? full })
        service = 'github'
      }
      const repo = row.github_repo as string
      const [owner, repoName] = repo.split('/')
      const ours = same(owner, org) && repoName.startsWith('web-') && repoName.endsWith(`-${shortId(siteId)}`)

      info ??= await github.getRepo(repo)
      let made = false
      if (!info) {
        if (!ours) return stop('El repositorio cargado para este cliente no existe o el acceso no lo ve. No se tocó nada: revisá el dato cargado.')
        const base = await github.getRepo(source)
        if (!base) return stop(`No se encontró template-${template} en GitHub. Revisá que exista y que el acceso de GitHub lo incluya.`)
        if (!base.isTemplate) return stop(`El repositorio template-${template} no está marcado como plantilla en GitHub. Marcalo y reintentá.`)
        made = await github.generateRepo(source, org, repoName, deps.isPrivate)
        if (made) left.repo = repo
      }

      // El repositorio recién generado puede tardar, y su rama por defecto recién se conoce cuando tiene commits.
      let branch: string | null = null
      for (let i = 0; !branch && i < ATTEMPTS; i++) {
        if (i) await deps.sleep(WAIT_MS)
        if (!info || (i && ours)) info = await github.getRepo(repo)
        if (!info) continue
        const no = refusal(info, ours)
        if (no) return stop(no)
        left.repo = repo
        const candidate = ours ? info.defaultBranch : row.github_branch
        if (await github.hasCommits(repo, candidate)) branch = candidate
      }
      if (!info && !made) return stop(ERRORS.github[1])
      if (!branch) {
        return info && !ours
          ? stop(`No se encontró la rama «${row.github_branch}» en el repositorio cargado. Corregila con el script.`)
          : stop(PREPARING, 'retry')
      }
      if (branch !== row.github_branch) {
        service = 'data'
        await deps.saveBranch(siteId, branch)
        row = await readRow()
      }

      service = 'vercel'
      const projectName = ours ? repoName : name
      const project =
        (await vercel.getProject(projectName)) ??
        (await vercel.createProject(projectName, repo)) ??
        (await vercel.getProject(projectName))
      if (!project) return stop(ERRORS.vercel[1])
      if (!same(project.repo, repo)) {
        return stop(`Ya existe un proyecto de Vercel llamado «${projectName}» conectado a otra cosa. No se tocó: revisalo en Vercel.`)
      }
      left.project = projectName
      row = await save({ vercel_project_id: project.id })
    } else if (!row.github_repo) {
      // Proyecto ya cargado: su web sale del repositorio al que está conectado, no de uno nuevo.
      service = 'vercel'
      const project = await vercel.getProject(row.vercel_project_id)
      if (!project?.repo) return stop('El proyecto de Vercel cargado no está conectado a un repositorio de GitHub. Revisalo en Vercel.')
      row = await save({ github_repo: project.repo, github_branch: project.branch ?? 'main' })
    }
    const repo = row.github_repo as string
    const projectId = row.vercel_project_id as string
    left.repo ??= repo
    left.project ??= projectId
    // Con el proyecto ya cargado no se pasó por la comprobación de arriba.
    if (hadProject && deps.isPrivate) {
      service = 'github'
      const info = await github.getRepo(repo)
      if (!info) return stop('El repositorio cargado para este cliente no existe o el acceso no lo ve. No se tocó nada: revisá el dato cargado.')
      if (!info.isPrivate) return stop(publicRepo(info.fullName))
    }

    // Desde acá la web ya existe: lo que falle se avisa, no la da por fallida.
    let warning: string | null = null
    let hook = row.deploy_hook
    if (!hook) {
      try {
        // shortcut: dos llamadas a la vez pueden dejar dos enlaces y dos primeros despliegues, inofensivos.
        const project = await vercel.getProject(projectId)
        const url =
          project?.hooks.find((h) => h.name === HOOK_NAME && h.ref === row.github_branch)?.url ??
          (await vercel.createDeployHook(projectId, HOOK_NAME, row.github_branch))
        if (!url) throw new Error('Vercel no devolvió el enlace de despliegue')
        hook = (await save({ deploy_hook: url })).deploy_hook
      } catch (e) {
        logFailure('web:enlace', siteId, e)
        warning = denied(e) ? HOOK_DENIED : HOOK_FAILED
      }
    }
    if (hook) {
      try {
        if (!(await vercel.hasDeployment(projectId))) {
          // Un enlace cargado a mano no se llama si no es de la API de Vercel.
          if (!hook.startsWith('https://api.vercel.com/')) throw new Error('el enlace de despliegue no es de la API de Vercel')
          await vercel.trigger(hook)
        }
      } catch (e) {
        logFailure('web:despliegue', siteId, e)
        warning = denied(e) ? DEPLOY_DENIED : DEPLOY_FAILED
      }
    }
    return { status: 'ready', repo, projectId, hasHook: Boolean(hook), warning }
  } catch (e) {
    logFailure(STEPS[service], siteId, e)
    return { status: 'failed', message: ERRORS[service][denied(e) ? 0 : 1] }
  }
}
