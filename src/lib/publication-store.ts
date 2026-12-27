// Única fuente en el navegador del estado de publicación: la leen la barra, la insignia, el menú y los avisos.
import type { LocatedError } from './publish/locate-errors.ts'
import type { Publication } from './publish/publish.ts'
import type { IssuesState } from './save-bar.ts'

// `publication` null = sin respuesta todavía. `version` sube con cada cambio guardado y hace volver a consultar.
export type PublicationSnapshot = {
  isAdmin: boolean; publication: Publication | null; issues: LocatedError[]; issuesState: IssuesState; saveError: string | null; dialogs: number; version: number
}

export const EMPTY_PUBLICATION: PublicationSnapshot = { isAdmin: false, publication: null, issues: [], issuesState: 'loading', saveError: null, dialogs: 0, version: 0 }
let snapshot = EMPTY_PUBLICATION
const listeners = new Set<() => void>()

export const getPublication = () => snapshot
export function setPublication(patch: Partial<PublicationSnapshot>) {
  snapshot = { ...snapshot, ...patch }
  listeners.forEach((onChange) => onChange())
}
export function subscribePublication(onChange: () => void) {
  listeners.add(onChange)
  return () => { listeners.delete(onChange) }
}
// Tras guardar, agregar o borrar: lo que se sabía ya no vale.
export const markSaved = () => setPublication({ publication: null, issuesState: 'loading', saveError: null, version: snapshot.version + 1 })
