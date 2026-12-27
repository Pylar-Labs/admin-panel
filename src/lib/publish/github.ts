// Adaptador de GitHub (spec 002): lee la versión del contrato de la web y escribe su archivo de datos.
// Puro: recibe el token y `fetch` (el cableado con las variables de entorno vive en `server-deps.ts`, `server-only`).
// Los errores nunca incluyen el token.
const API = 'https://api.github.com'
const DATA_PATH = 'src/content/site.data.json'
const SCHEMA_PATH = 'src/content/site.schema.ts'

type Opts = { token: string; fetch?: typeof fetch }

// La base devuelve el JSON con las claves reordenadas: dos archivos son «el mismo» si tienen el mismo contenido, aunque
// cambie el orden de las claves o el formato. El orden de las listas sí cuenta. Un archivo que no es JSON es «distinto».
const canon = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(canon)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, x]) => [k, canon(x)]))
    : v
export function sameContent(a: string, b: string): boolean {
  try {
    return JSON.stringify(canon(JSON.parse(a))) === JSON.stringify(canon(JSON.parse(b)))
  } catch {
    return false
  }
}

// Un 401/403 es un token vencido o sin permiso: reintentar no sirve (mismo nombre que cuando falta el token).
// Salvo el 403 por límite de peticiones, que es pasajero.
function failure({ status, headers }: Response, doing: string) {
  const error = new Error(`GitHub respondió ${status} ${doing}`)
  const limited = () => headers.get('x-ratelimit-remaining') === '0' || headers.has('retry-after')
  if (status === 401 || (status === 403 && !limited())) error.name = 'MissingCredentials'
  return error
}

export function createGithub({ token, fetch: f = fetch }: Opts) {
  const headers = (accept: string) => ({ Authorization: `Bearer ${token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' })
  const fileUrl = (repo: string, path: string) => `${API}/repos/${repo}/contents/${path}`

  // Versión del contrato que trae la web de ese cliente (null si no se puede leer).
  async function readSchemaVersion(repo: string, branch: string): Promise<string | null> {
    const res = await f(`${fileUrl(repo, SCHEMA_PATH)}?ref=${encodeURIComponent(branch)}`, { headers: headers('application/vnd.github.raw+json') })
    if (res.status === 404) return null
    if (!res.ok) throw failure(res, 'al leer la versión del contrato')
    return (await res.text()).match(/SCHEMA_VERSION = "([^"]+)"/)?.[1] ?? null
  }

  async function current(repo: string, branch: string): Promise<{ sha: string; content: string } | null> {
    const res = await f(`${fileUrl(repo, DATA_PATH)}?ref=${encodeURIComponent(branch)}`, { headers: headers('application/vnd.github+json') })
    if (res.status === 404) return null
    if (!res.ok) throw failure(res, 'al leer el archivo de datos')
    const json = (await res.json()) as { sha: string; content?: string }
    return { sha: json.sha, content: Buffer.from(json.content ?? '', 'base64').toString('utf8') }
  }

  // Último commit de la rama (para confirmar contra su despliegue cuando no hay nada que escribir).
  async function headSha(repo: string, branch: string): Promise<string> {
    const res = await f(`${API}/repos/${repo}/commits/${encodeURIComponent(branch)}`, { headers: headers('application/vnd.github.sha') })
    if (!res.ok) throw failure(res, 'al leer el último commit')
    return (await res.text()).trim()
  }

  // Escribe el archivo de datos; si el contenido ya es el mismo no hace commit y devuelve el último commit de la rama.
  // Ante un conflicto (409/422: el archivo cambió entre la lectura y la escritura) relee y reintenta una vez.
  async function writeData(repo: string, branch: string, content: string, message: string): Promise<{ changed: boolean; sha?: string }> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const existing = await current(repo, branch)
      if (existing && sameContent(existing.content, content)) return { changed: false, sha: await headSha(repo, branch) }
      const res = await f(fileUrl(repo, DATA_PATH), {
        method: 'PUT',
        headers: headers('application/vnd.github+json'),
        body: JSON.stringify({ message, content: Buffer.from(content, 'utf8').toString('base64'), branch, ...(existing ? { sha: existing.sha } : {}) }),
      })
      if (res.ok) return { changed: true, sha: ((await res.json()) as { commit?: { sha?: string } }).commit?.sha }
      if (res.status !== 409 && res.status !== 422) throw failure(res, 'al escribir el archivo de datos')
    }
    throw new Error('GitHub: conflicto al escribir el archivo de datos')
  }

  // null si no existe (o el token no lo ve).
  async function getRepo(repo: string): Promise<{ fullName: string; defaultBranch: string; isPrivate: boolean; isTemplate: boolean; templateRepo: string | null } | null> {
    const res = await f(`${API}/repos/${repo}`, { headers: headers('application/vnd.github+json') })
    if (res.status === 404) return null
    if (!res.ok) throw failure(res, 'al leer el repositorio')
    const json = (await res.json()) as { full_name: string; default_branch: string; private?: boolean; is_template?: boolean; template_repository?: { full_name: string } | null }
    return { fullName: json.full_name, defaultBranch: json.default_branch, isPrivate: json.private === true, isTemplate: json.is_template === true, templateRepo: json.template_repository?.full_name ?? null }
  }

  // false si GitHub lo rechaza con 422 (lo habitual: ese nombre ya existe; quien llama lo comprueba).
  async function generateRepo(template: string, owner: string, name: string, isPrivate: boolean): Promise<boolean> {
    const res = await f(`${API}/repos/${template}/generate`, {
      method: 'POST',
      headers: headers('application/vnd.github+json'),
      body: JSON.stringify({ owner, name, private: isPrivate, include_all_branches: false }),
    })
    if (res.status === 422) return false
    if (!res.ok) throw failure(res, 'al crear el repositorio')
    return true
  }

  // Un repositorio recién generado está vacío un momento (409 o 404); una rama que no existe responde 422.
  async function hasCommits(repo: string, branch: string): Promise<boolean> {
    const res = await f(`${API}/repos/${repo}/commits/${encodeURIComponent(branch)}`, { headers: headers('application/vnd.github.sha') })
    if (res.status === 404 || res.status === 409 || res.status === 422) return false
    if (!res.ok) throw failure(res, 'al leer el último commit')
    return true
  }

  return { readSchemaVersion, writeData, getRepo, generateRepo, hasCommits }
}
