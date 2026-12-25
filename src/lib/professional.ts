// Datos propios del template profesional en «Mi negocio». Módulo puro (se prueba con `node --test`).
import type { Credential, SiteConfig, SitePages } from '../types/database.ts'

export type CredentialRow = Required<Credential>
export type ProfessionalForm = {
  profession: string
  education: CredentialRow[]
  experience: CredentialRow[]
  calcom_url: string
  pages: Required<SitePages>
}

// Las columnas `jsonb` pueden venir ausentes o nulas (o con otra forma): se leen como vacías.
const rows = (list: unknown): CredentialRow[] =>
  Array.isArray(list) ? list.map((c) => ({ title: c?.title ?? '', place: c?.place ?? '', period: c?.period ?? '' })) : []

export function professionalForm(config: Partial<SiteConfig> | null | undefined): ProfessionalForm {
  return {
    profession: config?.profession ?? '',
    education: rows(config?.about_education),
    experience: rows(config?.about_experience),
    calcom_url: config?.calcom_url ?? '',
    pages: { services: config?.pages?.services === true, about: config?.pages?.about === true, contact: config?.pages?.contact === true },
  }
}

const filled = (c: CredentialRow) => Boolean(c.title.trim() || c.place.trim() || c.period.trim())

// Lo que se guarda: igual que en el resto, solo se descartan las filas totalmente vacías.
export function professionalColumns(form: ProfessionalForm) {
  return {
    profession: form.profession,
    about_education: form.education.filter(filled),
    about_experience: form.experience.filter(filled),
    calcom_url: form.calcom_url.trim() || null,
    pages: form.pages,
  }
}

// Solo un aviso inmediato (no bloquea): el resto de la regla la juzga el validador del contrato.
export const needsCalcomUrl = (value: string) =>
  value.trim() !== '' && !/^https:\/\/([a-z0-9-]+\.)*cal\.com\/(?!\/)[^\s\\]+$/i.test(value.trim())
