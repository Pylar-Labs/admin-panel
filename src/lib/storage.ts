// Ruta de un archivo del bucket a partir de su URL pública (módulo puro, sin imports relativos).
// Sirve para borrar el archivo cuando se quita la imagen (galería, logo, imagen principal).
// Con `folder` solo devuelve rutas DENTRO de esa carpeta (la del sitio): nunca se borra algo de otro sitio.
// Los nombres con `#` o `?` quedarían cortados en la URL pública: por eso los nombres se sanean al subir (safeFileName).
export function storagePathFromUrl(url: string | null | undefined, bucket: string, folder?: string): string | null {
  if (!url) return null
  let pathname: string
  try {
    pathname = new URL(url).pathname
  } catch {
    return null
  }
  const marker = `/storage/v1/object/public/${bucket}/`
  const at = pathname.indexOf(marker)
  if (at === -1) return null
  let path: string
  try {
    path = decodeURIComponent(pathname.slice(at + marker.length))
  } catch {
    return null
  }
  if (!path || path.split('/').some((part) => part === '' || part === '.' || part === '..')) return null
  if (folder !== undefined && !path.startsWith(`${folder}/`)) return null
  return path
}

// Ruta nueva en cada subida: nunca se reemplaza un archivo que la web publicada pueda estar usando. `base` empieza por `<site_id>/`.
// Los archivos que quedan sin referencia se aceptan: se van al borrar el cliente (borrado de todo el prefijo).
export const uniquePath = (base: string, fileName: string) => `${base}-${crypto.randomUUID()}-${safeFileName(fileName)}`

// Guarda y, solo si salió bien, borra los archivos que quedaron sin uso, siempre dentro de la carpeta del sitio.
export async function saveThenRemove<E>(
  save: () => Promise<{ error?: E | null }>, urls: (string | null | undefined)[], siteId: string, remove: (path: string) => Promise<unknown>
): Promise<E | null> {
  const { error } = await save()
  if (error) return error
  for (const url of urls) {
    const path = storagePathFromUrl(url, 'images', siteId)
    if (path) await remove(path)
  }
  return null
}

type MainImages = { logo: string | null; hero: string | null }

// Templates cuyas fotos (principal, galería) van en lo publicado: su archivo no se borra al quitarlas o reemplazarlas.
export const publishedImages = (template: string | null | undefined) =>
  template === 'portfolio' || template === 'profesional' || template === 'restaurante'

// Archivos a borrar tras guardar el logo y la imagen principal: los que se quitaron o reemplazaron. Si la imagen principal va en lo
// publicado (portfolio y profesional), ninguno: borrarla rompería la web hasta volver a publicar.
export function removedMainImages(published: boolean, saved: MainImages, next: MainImages): string[] {
  if (published) return []
  return [saved.logo, saved.hero].filter((url): url is string => !!url && url !== next.logo && url !== next.hero)
}

// Nombre de archivo que el almacenamiento acepta: sin acentos ni `ñ` (rechaza la clave con InvalidKey), sin espacios ni símbolos
// (`#`, `?`, `%`, barras), sin puntos ni guiones al inicio ni al final y de largo acotado. Conserva la extensión.
export function safeFileName(name: string): string {
  const ext = name.match(/\.[A-Za-z0-9]{1,8}$/)?.[0] ?? ''
  const base = name
    .slice(0, name.length - ext.length)
    .normalize('NFD')
    .replace(/\p{M}+/gu, '') // marcas combinantes (tildes, diéresis, la virgulilla de la ñ) tras normalizar
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 80)
    .replace(/[-.]+$/g, '')
  return `${base || 'imagen'}${ext}`
}
