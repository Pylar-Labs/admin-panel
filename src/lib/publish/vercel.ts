// Adaptador de Vercel (spec 002): confirma el despliegue de una publicación y fuerza uno con el enlace del sitio.
// Puro: recibe el token y `fetch` (el cableado con las variables de entorno vive en `server-deps.ts`, `server-only`).
// Los errores nunca incluyen el token ni el enlace de despliegue.
type Opts = { token: string; teamId?: string; fetch?: typeof fetch }
type RawProject = {
  id: string
  link?: { type?: string; org?: string; repo?: string; productionBranch?: string; deployHooks?: { name: string; ref: string; url: string }[] }
}

// Un 401/403 es un token vencido o sin permiso: reintentar no sirve (mismo nombre que cuando falta el token).
function failure(status: number, message: string) {
  const error = new Error(message)
  if (status === 401 || status === 403) error.name = 'MissingCredentials'
  return error
}

export function createVercel({ token, teamId, fetch: f = fetch }: Opts) {
  // Despliegue de producción más nuevo creado desde el inicio de la publicación (y, si hubo commit, con ese commit).
  async function latestDeployment(projectId: string | null, { sinceMs, sha }: { sinceMs: number; sha: string | null }): Promise<{ state: string } | null> {
    if (!projectId) throw new Error('El sitio no tiene proyecto de Vercel cargado')
    const query = new URLSearchParams({ projectId, target: 'production', since: String(sinceMs), limit: '20' })
    if (teamId) query.set('teamId', teamId)
    const res = await f(`https://api.vercel.com/v6/deployments?${query}`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) throw failure(res.status, `Vercel respondió ${res.status} al consultar los despliegues`)
    const { deployments = [] } = (await res.json()) as { deployments?: { state?: string; readyState?: string; created: number; meta?: { githubCommitSha?: string } }[] }
    const newest = deployments.filter((d) => !sha || d.meta?.githubCommitSha === sha).sort((a, b) => b.created - a.created)[0]
    return newest ? { state: newest.state ?? newest.readyState ?? 'UNKNOWN' } : null
  }
  // Llamada a la API con el token y, si hay, el equipo. Con `body` es un POST.
  function call(path: string, body?: unknown) {
    const url = new URL(path, 'https://api.vercel.com')
    if (teamId) url.searchParams.set('teamId', teamId)
    return f(url.toString(), {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  }
  async function read<T>(res: Response, doing: string): Promise<T> {
    if (!res.ok) throw failure(res.status, `Vercel respondió ${res.status} ${doing}`)
    return (await res.json()) as T
  }
  const toProject = ({ id, link }: RawProject) => ({
    id,
    repo: link?.type === 'github' && link.org && link.repo ? `${link.org}/${link.repo}` : null,
    branch: link?.productionBranch ?? null,
    hooks: link?.deployHooks ?? [],
  })

  async function getProject(idOrName: string) {
    const res = await call(`/v9/projects/${encodeURIComponent(idOrName)}`)
    return res.status === 404 ? null : toProject(await read<RawProject>(res, 'al leer el proyecto'))
  }

  // null si ya hay un proyecto con ese nombre.
  async function createProject(name: string, repo: string) {
    const res = await call('/v11/projects', { name, framework: 'astro', gitRepository: { type: 'github', repo } })
    return res.status === 409 ? null : toProject(await read<RawProject>(res, 'al crear el proyecto'))
  }

  // No está en la doc de la API: es el que usa el CLI oficial (vercel/vercel, commands/deploy-hooks/create.ts).
  async function createDeployHook(projectId: string, name: string, ref: string): Promise<string | null> {
    const res = await call(`/v2/projects/${encodeURIComponent(projectId)}/deploy-hooks`, { name, ref })
    const project = toProject(await read<RawProject>(res, 'al crear el enlace de despliegue'))
    return project.hooks.find((h) => h.name === name && h.ref === ref)?.url ?? null
  }

  async function hasDeployment(projectId: string): Promise<boolean> {
    const res = await call(`/v6/deployments?${new URLSearchParams({ projectId, limit: '1' })}`)
    const { deployments = [] } = await read<{ deployments?: unknown[] }>(res, 'al consultar los despliegues')
    return deployments.length > 0
  }

  // Dirección pública: el dominio propio más corto; si no hay, el `.vercel.app`. No se deduce del nombre del proyecto.
  async function productionUrl(projectId: string): Promise<string | null> {
    const res = await call(`/v9/projects/${encodeURIComponent(projectId)}/domains?production=true&redirects=false&verified=true&limit=100`)
    const { domains = [] } = await read<{ domains?: { name: string }[] }>(res, 'al consultar los dominios')
    const names = domains.map((d) => d.name).sort((a, b) => a.length - b.length)
    const name = names.find((n) => !n.endsWith('.vercel.app')) ?? names[0]
    return name ? `https://${name}` : null
  }

  return { latestDeployment, getProject, createProject, createDeployHook, hasDeployment, productionUrl }
}

// El enlace de despliegue de cada sitio es un secreto: si responde mal, el mensaje no lo repite.
export async function triggerDeploy(hook: string, f: typeof fetch = fetch): Promise<void> {
  const res = await f(hook, { method: 'POST' })
  if (!res.ok) throw failure(res.status, `El enlace de despliegue respondió ${res.status}`)
}
