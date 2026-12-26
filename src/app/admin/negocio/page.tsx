'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { upsertSiteConfig } from '@/lib/supabase/queries'
import { saveErrorMessage } from '@/lib/utils'
import { examplesFor, RESTAURANT_EXAMPLES } from '@/lib/examples'
import { contractFor } from '@/lib/contract/for-template'
import { CONTRACTS } from '@/lib/contract/contract.generated'
import { needsCalcomUrl, professionalColumns, professionalForm } from '@/lib/professional'
import { CredentialList } from '@/components/admin/CredentialList'
import { Switch } from '@/components/ui/switch'
import { isOverMaxItems, isValidWhatsapp, needsFullUrl } from '@/lib/contract/limits'
import { anchorsFor } from '@/lib/publish/locate-errors'
import { SiteConfigGate } from '@/components/admin/SiteConfigGate'
import { SaveBar } from '@/components/admin/SaveBar'
import { usePublication } from '@/hooks/usePublication'
import { focusWhenReady } from '@/hooks/useGoToField'
import { anchorFor, cardOf, isDirty } from '@/lib/save-bar'
import { LimitedField } from '@/components/admin/LimitedField'
import { NativeSelect } from '@/components/admin/NativeSelect'
import { NotPublishedNotice } from '@/components/admin/NotPublishedNotice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SectionIssues } from '@/components/admin/SectionIssues'
import type { TextLimit } from '@/lib/contract/limits'
import { hoursForm, statList, textList, titlesForm } from '@/lib/restaurant'
import type { HoursSchedule, RestaurantSectionKey, SectionKey, SiteConfig } from '@/types/database'


type TitleKey = SectionKey | RestaurantSectionKey
const TITLE_KEYS: TitleKey[] = ['services', 'products', 'testimonials', 'menu', 'gallery', 'location', 'contact']
const RESTAURANT_SECTIONS: { key: TitleKey; label: string }[] = [
  { key: 'menu', label: 'Menú' },
  { key: 'gallery', label: 'Galería' },
  { key: 'location', label: 'Ubicación y horarios' },
  { key: 'contact', label: 'Contacto' },
]

const DAYS: { key: keyof HoursSchedule; label: string }[] = [
  { key: 'lunes', label: 'Lunes' },
  { key: 'martes', label: 'Martes' },
  { key: 'miercoles', label: 'Miércoles' },
  { key: 'jueves', label: 'Jueves' },
  { key: 'viernes', label: 'Viernes' },
  { key: 'sabado', label: 'Sábado' },
  { key: 'domingo', label: 'Domingo' },
]

const LANGUAGE_NAMES: Record<string, string> = { es: 'Español', en: 'English', pt: 'Português (Brasil)' }

const URL_MODE = 'url'

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'services', label: 'Servicios' },
  { key: 'products', label: 'Productos' },
  { key: 'testimonials', label: 'Testimonios' },
  { key: 'contact', label: 'Contacto' },
]

const PAGES: { key: 'services' | 'about' | 'contact'; label: string }[] = [
  { key: 'services', label: 'Servicios' },
  { key: 'about', label: 'Sobre mí' },
  { key: 'contact', label: 'Contacto' },
]

const nullIfEmpty = (s: string) => (s.trim() ? s : null)

// Texto + destino de un botón del inicio (RF-2). El destino se elige entre secciones o es una URL http(s).
function ButtonFields({
  id, title, label, href, onChange, required, labelLimit, targets, flagInvalidAnchor,
}: {
  id: string
  title: string
  label: string
  href: string
  onChange: (label: string, href: string) => void
  required?: boolean
  labelLimit: TextLimit
  targets: [string, string][]
  flagInvalidAnchor: boolean
}) {
  const isAnchor = targets.some(([v]) => v === href)
  // Un destino interno guardado que este template no tiene se muestra tal cual, marcado como no válido.
  const invalidAnchor = flagInvalidAnchor && !isAnchor && href.startsWith('#')
  const mode = isAnchor || invalidAnchor ? href : href === '' ? '' : URL_MODE
  return (
    <div role="group" aria-label={title} className="space-y-3 rounded-lg border p-3">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {required && !label && !href && (
        <Button type="button" variant="outline" size="sm" className="h-auto min-h-11 whitespace-normal" onClick={() => onChange('Contactanos', '#contacto')}>
          Usar sugerencia: «Contactanos» → Contacto
        </Button>
      )}
      <div className="space-y-2">
        <Label htmlFor={`${id}-label`}>Texto del botón{required && ' (obligatorio para publicar)'}</Label>
        <LimitedField id={`${id}-label`} value={label} onChange={(v) => onChange(v, href)} limit={labelLimit} placeholder="Ej: Contactanos" />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-href`}>A dónde lleva{required && ' (obligatorio para publicar)'}</Label>
        <NativeSelect
          id={`${id}-href`}
          value={mode}
          aria-invalid={invalidAnchor || undefined}
          aria-describedby={invalidAnchor ? `${id}-href-error` : undefined}
          onChange={(e) => onChange(label, e.target.value === URL_MODE ? 'https://' : e.target.value)}
        >
          <option value="">Elegí un destino…</option>
          {invalidAnchor && <option value={href}>{href} (no válido en tu web)</option>}
          {targets.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
          <option value={URL_MODE}>Otra dirección (URL)</option>
        </NativeSelect>
        {invalidAnchor && <p id={`${id}-href-error`} className="text-xs text-destructive">Este destino no existe en tu web. Elegí otro para poder publicar.</p>}
        {mode === URL_MODE && (
          <>
            <Input aria-label={`Dirección (URL) de ${title.toLowerCase()}`} aria-invalid={!/^https?:\/\//i.test(href) || undefined} aria-describedby={/^https?:\/\//i.test(href) ? undefined : `${id}-url-error`} value={href} onChange={(e) => onChange(label, e.target.value)} placeholder="https://..." />
            {!/^https?:\/\//i.test(href) && (
              <p id={`${id}-url-error`} className="text-xs text-destructive">Tiene que empezar con http:// o https:// para poder publicarse.</p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function NegocioForm({ siteId, config }: { siteId: string; config: SiteConfig | null }) {
  const template = config?.template ?? 'landing'
  const portfolio = template === 'portfolio'
  const professional = template === 'profesional'
  const P = CONTRACTS.profesional // campos que solo tiene el contrato profesional
  const CONTRACT = contractFor(template)
  const L = CONTRACT.limits
  const examples = examplesFor(template)
  const [pro, setPro] = useState(() => professionalForm(config))
  // Portfolio no tiene secciones de servicios ni testimonios; el catálogo se llama «Proyectos».
  const restaurant = template === 'restaurante'
  const R = CONTRACTS.restaurante // campos que solo tiene el contrato de restaurante
  const sections: { key: TitleKey; label: string }[] = restaurant
    ? RESTAURANT_SECTIONS
    : SECTIONS.filter((s) => !portfolio || s.key === 'products' || s.key === 'contact').map((s) => (portfolio && s.key === 'products' ? { ...s, label: 'Proyectos' } : s))
  const targets = anchorsFor(template)
  const [pf, setPf] = useState({ profession: config?.profession ?? '', cv_url: config?.cv_url ?? '' })
  const [isPending, startTransition] = useTransition()

  const [fields, setFields] = useState(() => ({
    business_name: config?.business_name ?? '',
    tagline: config?.tagline ?? '',
    description: config?.description ?? '',
    phone: config?.phone ?? '',
    whatsapp: config?.whatsapp ?? '',
    email: config?.email ?? '',
    address: config?.address ?? '',
    map_embed_url: config?.map_embed_url ?? '',
    hero_title: config?.hero_title ?? '',
    hero_subtitle: config?.hero_subtitle ?? '',
    about_title: config?.about_title ?? '',
    about_body: config?.about_body ?? '',
    hero_cta_primary_label: config?.hero_cta_primary_label ?? '',
    hero_cta_primary_href: config?.hero_cta_primary_href ?? '',
    hero_cta_secondary_label: config?.hero_cta_secondary_label ?? '',
    hero_cta_secondary_href: config?.hero_cta_secondary_href ?? '',
    language: config?.language ?? 'es',
  }))
  const [hours, setHours] = useState(() => hoursForm(config?.hours))
  const [stats, setStats] = useState(() => statList(config?.about_stats))
  const [highlights, setHighlights] = useState(() => textList(config?.about_highlights))
  const [titles, setTitles] = useState(() => titlesForm(config?.section_titles, TITLE_KEYS))
  const [directions, setDirections] = useState(config?.directions_url ?? '')

  const draft = { pro, pf, fields, hours, stats, highlights, titles, directions }
  const [baseline, setBaseline] = useState(draft) // lo último guardado

  function discard() {
    setPro(baseline.pro)
    setPf(baseline.pf)
    setFields(baseline.fields)
    setHours(baseline.hours)
    setStats(baseline.stats)
    setHighlights(baseline.highlights)
    setTitles(baseline.titles)
    setDirections(baseline.directions)
  }

  // Índice «En esta página»: cuántos datos faltan en cada tarjeta.
  const cards: [string, string][] = [
    ['s-datos', 'Datos generales'], ['s-idioma', 'Idioma de la web'], ['s-inicio', 'Inicio de la web'],
    ['s-nosotros', professional ? 'Sobre mí' : restaurant ? 'Nosotros' : 'Quiénes somos'], ['s-contacto', 'Contacto'],
    ...(restaurant ? [['s-ubicacion', 'Ubicación'] as [string, string]] : []),
    ...(professional ? [['s-turnos', 'Turnos online'], ['s-paginas', 'Páginas propias']] as [string, string][] : [['s-horarios', 'Horarios de atención'] as [string, string]]),
    ['s-titulos', 'Títulos de las secciones'],
  ]
  const missingCards = usePublication().issues.map((issue) => {
    const location = issue.locations.find((l) => l.section === 'negocio')
    const anchor = location && anchorFor(location, issue.path)
    return anchor ? cardOf(anchor, restaurant) : null
  })

  function set(key: keyof typeof fields) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFields((prev) => ({ ...prev, [key]: e.target.value }))
  }
  // Para los campos con contador (LimitedField entrega el texto, no el evento).
  function setText(key: keyof typeof fields) {
    return (value: string) => setFields((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    // Se guarda lo escrito aunque pase un límite (RF-7); solo se descartan filas totalmente vacías.
    const section_titles = Object.fromEntries(
      sections.flatMap(({ key }) => {
        const entry = Object.fromEntries(
          Object.entries(titles[key]).filter(([, v]) => v.trim())
        )
        return Object.keys(entry).length ? [[key, entry]] : []
      })
    )
    startTransition(async () => {
      const { error } = await upsertSiteConfig(siteId, {
        ...fields,
        // Columnas propias de cada template: a los demás no se les envían.
        ...(portfolio ? { profession: pf.profession, cv_url: nullIfEmpty(pf.cv_url.trim()) } : {}),
        ...(professional ? professionalColumns(pro) : {}),
        // La web profesional arma el mapa con la dirección y no tiene horarios: `undefined` no viaja a la base.
        map_embed_url: professional ? undefined : fields.map_embed_url,
        about_title: nullIfEmpty(fields.about_title),
        about_body: nullIfEmpty(fields.about_body),
        hero_cta_primary_label: nullIfEmpty(fields.hero_cta_primary_label),
        hero_cta_primary_href: nullIfEmpty(fields.hero_cta_primary_href),
        hero_cta_secondary_label: nullIfEmpty(fields.hero_cta_secondary_label),
        hero_cta_secondary_href: nullIfEmpty(fields.hero_cta_secondary_href),
        // Restaurante no tiene cifras; «Cómo llegar» es solo suyo. El contrato no admite espacios en las URL.
        about_stats: restaurant ? undefined : stats.filter((s) => s.value.trim() || s.label.trim()),
        ...(restaurant ? { directions_url: nullIfEmpty(directions.trim()), map_embed_url: fields.map_embed_url.trim() } : {}),
        about_highlights: highlights.filter((h) => h.trim()),
        section_titles,
        hours: professional ? undefined : hours,
      })
      if (error) { toast.error(saveErrorMessage(error)); return }
      setBaseline(draft)
      toast.success('Cambios guardados')
    })
  }

  const whatsappBad = fields.whatsapp !== '' && !isValidWhatsapp(fields.whatsapp, CONTRACT.whatsappDigits)

  return (
    <div className="min-[1240px]:grid min-[1240px]:grid-cols-[minmax(0,42rem)_13rem] min-[1240px]:items-start min-[1240px]:gap-10">
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Mi negocio</h1>
        <p className="mt-1 text-sm text-muted-foreground">Información general que aparece en tu sitio web.</p>
      </div>

      <SectionIssues section="negocio" />

      <form id="negocio-form" onSubmit={handleSubmit} className="space-y-6">
        <Card id="s-datos" tabIndex={-1}>
          <CardHeader><CardTitle className="text-base">Datos generales</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="business_name">Nombre del negocio</Label>
              <LimitedField id="business_name" value={fields.business_name} onChange={setText('business_name')} limit={L['name']} placeholder={examples.businessName} />
            </div>
            {professional && (
              <div className="space-y-2">
                <Label htmlFor="specialty">Especialidad (obligatoria para publicar)</Label>
                <LimitedField id="specialty" value={pro.profession} onChange={(v) => setPro((p) => ({ ...p, profession: v }))} limit={P.limits.specialty} placeholder="Ej: Kinesiología deportiva" />
              </div>
            )}
            {portfolio && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="profession">Profesión (obligatoria para publicar)</Label>
                  <LimitedField id="profession" value={pf.profession} onChange={(v) => setPf((p) => ({ ...p, profession: v }))} limit={L['profession' as keyof typeof L]} placeholder="Ej: Fotógrafa de bodas" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cv_url">Enlace al CV (opcional)</Label>
                  <LimitedField id="cv_url" value={pf.cv_url} onChange={(v) => setPf((p) => ({ ...p, cv_url: v }))} limit={L['cv' as keyof typeof L]} placeholder="https://..." invalid={needsFullUrl(pf.cv_url)} describedBy={needsFullUrl(pf.cv_url) ? 'cv_url-error' : undefined} />
                  {needsFullUrl(pf.cv_url) && <p id="cv_url-error" className="text-xs text-destructive">Pegá la dirección completa, empezando con https://. Se guarda igual, pero hace falta para publicar.</p>}
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="tagline">Eslogan</Label>
              <LimitedField id="tagline" value={fields.tagline} onChange={setText('tagline')} limit={L['tagline']} placeholder="Una frase corta que te representa" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descripción</Label>
              <LimitedField id="description" multiline value={fields.description} onChange={setText('description')} limit={L['description']} placeholder={examples.description} />
            </div>
          </CardContent>
        </Card>

        <Card id="s-idioma" tabIndex={-1}>
          <CardHeader><CardTitle className="text-base">Idioma de la web</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <NativeSelect id="language" aria-label="Idioma de la web" aria-describedby="language-help" value={fields.language} onChange={(e) => setFields((p) => ({ ...p, language: e.target.value }))}>
              {CONTRACT.languages.map((code) => <option key={code} value={code}>{LANGUAGE_NAMES[code] ?? code}</option>)}
            </NativeSelect>
            <p id="language-help" className="text-xs text-muted-foreground">Cambia los textos fijos de la web (menú, botones, pie). Lo que escribís vos no se traduce: escribilo en el idioma que elijas.</p>
          </CardContent>
        </Card>

        <Card id="s-inicio" tabIndex={-1}>
          <CardHeader><CardTitle className="text-base">Inicio de la web</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="hero_title">Título principal</Label>
              <LimitedField id="hero_title" value={fields.hero_title} onChange={setText('hero_title')} limit={L['hero.headline']} placeholder={examples.headline} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hero_subtitle">Subtítulo</Label>
              <LimitedField id="hero_subtitle" multiline value={fields.hero_subtitle} onChange={setText('hero_subtitle')} limit={L['hero.subheadline']} placeholder={examples.subheadline} />
            </div>
            <ButtonFields
              id="cta-primary"
              title="Botón principal"
              required
              labelLimit={L['hero.ctaPrimary.label']}
              targets={targets} flagInvalidAnchor={portfolio || professional || restaurant}
              label={fields.hero_cta_primary_label}
              href={fields.hero_cta_primary_href}
              onChange={(l, h) => setFields((p) => ({ ...p, hero_cta_primary_label: l, hero_cta_primary_href: h }))}
            />
            <ButtonFields
              id="cta-secondary"
              title="Botón secundario (opcional)"
              labelLimit={L['hero.ctaPrimary.label']}
              targets={targets} flagInvalidAnchor={portfolio || professional || restaurant}
              label={fields.hero_cta_secondary_label}
              href={fields.hero_cta_secondary_href}
              onChange={(l, h) => setFields((p) => ({ ...p, hero_cta_secondary_label: l, hero_cta_secondary_href: h }))}
            />
          </CardContent>
        </Card>

        <Card id="s-nosotros" tabIndex={-1}>
          <CardHeader><CardTitle className="text-base">{professional ? 'Sobre mí' : restaurant ? 'Nosotros' : 'Quiénes somos'}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="about_title">Título</Label>
              <LimitedField id="about_title" value={fields.about_title} onChange={setText('about_title')} limit={L['about.title']} placeholder={restaurant ? RESTAURANT_EXAMPLES.aboutTitle : undefined} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="about_body">Texto</Label>
              <LimitedField id="about_body" multiline rows={4} value={fields.about_body} onChange={setText('about_body')} limit={L['about.body']} />
            </div>

            {professional && (
              <>
                <div id="about-education" tabIndex={-1}>
                <CredentialList
                  legend="Formación" noun="formación" max={P.maxItems['about.education']}
                  items={pro.education} onChange={(education) => setPro((p) => ({ ...p, education }))}
                  limits={{ title: P.limits['about.education[].title'], place: P.limits['about.education[].place'], period: P.limits['about.education[].period'] }}
                />
                </div>
                <div id="about-experience" tabIndex={-1}>
                <CredentialList
                  legend="Experiencia" noun="experiencia" max={P.maxItems['about.experience']}
                  items={pro.experience} onChange={(experience) => setPro((p) => ({ ...p, experience }))}
                  limits={{ title: P.limits['about.experience[].title'], place: P.limits['about.experience[].place'], period: P.limits['about.experience[].period'] }}
                />
                </div>
              </>
            )}

            {!restaurant && (
            <div id="about-stats" tabIndex={-1} className="space-y-2">
              <Label>Cifras (opcional, hasta {CONTRACT.maxItems['about.stats']})</Label>
              {stats.map((s, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-[1fr_2fr]">
                    <LimitedField aria-label={`Cifra ${i + 1}: número`} value={s.value} onChange={(v) => setStats((a) => a.map((x, j) => (j === i ? { ...x, value: v } : x)))} limit={L['about.stats[].value']} placeholder="+14" />
                    <LimitedField aria-label={`Cifra ${i + 1}: qué cuenta`} value={s.label} onChange={(v) => setStats((a) => a.map((x, j) => (j === i ? { ...x, label: v } : x)))} limit={L['about.stats[].label']} placeholder="años de experiencia" />
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label="Quitar cifra" onClick={() => setStats((a) => a.filter((_, j) => j !== i))}>
                    <Trash2 size={15} />
                  </Button>
                </div>
              ))}
              {isOverMaxItems(stats.length, CONTRACT.maxItems['about.stats']) && (
                <p className="text-xs text-destructive">Máximo {CONTRACT.maxItems['about.stats']} cifras: se guardan igual, pero hay que dejar {CONTRACT.maxItems['about.stats']} para publicar.</p>
              )}
              <Button type="button" variant="outline" size="sm" onClick={() => setStats((a) => [...a, { value: '', label: '' }])}>
                <Plus size={14} /><span className="ml-1">Agregar cifra</span>
              </Button>
            </div>
            )}

            <div id="about-highlights" tabIndex={-1} className="space-y-2">
              <Label>Destacados (opcional, hasta {CONTRACT.maxItems['about.highlights']})</Label>
              {highlights.map((h, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <Label htmlFor={`highlight-${i}`} className="sr-only">Destacado {i + 1}</Label>
                    <LimitedField id={`highlight-${i}`} value={h} onChange={(v) => setHighlights((a) => a.map((x, j) => (j === i ? v : x)))} limit={L['about.highlights[]']} placeholder={restaurant ? RESTAURANT_EXAMPLES.highlight : undefined} />
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Quitar destacado ${i + 1}`}onClick={() => setHighlights((a) => a.filter((_, j) => j !== i))}>
                    <Trash2 size={15} />
                  </Button>
                </div>
              ))}
              {isOverMaxItems(highlights.length, CONTRACT.maxItems['about.highlights']) && (
                <p className="text-xs text-destructive">Máximo {CONTRACT.maxItems['about.highlights']} destacados: se guardan igual, pero hay que dejar {CONTRACT.maxItems['about.highlights']} para publicar.</p>
              )}
              <Button type="button" variant="outline" size="sm" onClick={() => setHighlights((a) => [...a, ''])}>
                <Plus size={14} /><span className="ml-1">Agregar destacado</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card id="s-contacto" tabIndex={-1}>
          <CardHeader><CardTitle className="text-base">Contacto</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Teléfono</Label>
                <Input id="phone" value={fields.phone} onChange={set('phone')} placeholder="+54 341 000-0000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp (solo números)</Label>
                <Input id="whatsapp" value={fields.whatsapp} onChange={set('whatsapp')} placeholder="5493410000000" aria-invalid={whatsappBad || undefined} aria-describedby="whatsapp-help" />
                <p id="whatsapp-help" className={whatsappBad ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
                  Solo dígitos con código de país, de {CONTRACT.whatsappDigits.min} a {CONTRACT.whatsappDigits.max}, sin +, espacios ni guiones.
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email de contacto</Label>
              <LimitedField id="email" value={fields.email} onChange={setText('email')} limit={L['contact.email']} placeholder={examples.email} />
            </div>
            {!restaurant && (
              <div className="space-y-2">
                <Label htmlFor="address">Dirección</Label>
                <LimitedField id="address" value={fields.address} onChange={setText('address')} limit={L['contact.address']} placeholder="Calle 123, Ciudad" />
              </div>
            )}
            {professional ? (
              <p className="text-xs text-muted-foreground">Con la dirección, tu web muestra el mapa. Sin dirección no hay mapa.</p>
            ) : !restaurant && (
              <div className="space-y-2">
                <Label htmlFor="map_embed_url">URL del mapa de Google Maps</Label>
                <Textarea id="map_embed_url" value={fields.map_embed_url} onChange={set('map_embed_url')} placeholder="https://www.google.com/maps/embed?pb=..." rows={2} />
                <NotPublishedNotice />
              </div>
            )}
          </CardContent>
        </Card>

        {restaurant && (
          <Card id="s-ubicacion" tabIndex={-1}>
            <CardHeader><CardTitle className="text-base">Ubicación</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="address">Dirección del local</Label>
                <LimitedField id="address" value={fields.address} onChange={setText('address')} limit={R.limits['location.address']} placeholder={RESTAURANT_EXAMPLES.address} describedBy="address-help" />
                <p id="address-help" className="text-xs text-muted-foreground">Para mostrar el mapa o «Cómo llegar» hace falta la dirección.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="map_embed_url">Mapa de Google Maps (opcional)</Label>
                <Textarea id="map_embed_url" value={fields.map_embed_url} onChange={set('map_embed_url')} placeholder="https://www.google.com/maps/embed?pb=..." rows={2} aria-describedby="map-help" />
                <p id="map-help" className="text-xs text-muted-foreground">En Google Maps: Compartir → Insertar un mapa, y pegá la dirección que empieza con https:// dentro de src.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="directions_url">Enlace de «Cómo llegar» (opcional)</Label>
                <Input id="directions_url" inputMode="url" value={directions} onChange={(e) => setDirections(e.target.value)} placeholder={RESTAURANT_EXAMPLES.directions} aria-invalid={needsFullUrl(directions) || undefined} aria-describedby={needsFullUrl(directions) ? 'directions-error directions-help' : 'directions-help'} />
                {needsFullUrl(directions) && <p id="directions-error" className="text-xs text-destructive">Pegá la dirección completa, empezando con https://. Se guarda igual, pero hace falta para publicar.</p>}
                <p id="directions-help" className="text-xs text-muted-foreground">Si lo dejás vacío, el botón busca tu dirección en Google Maps.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {professional && (
          <>
            <Card id="s-turnos" tabIndex={-1}>
              <CardHeader><CardTitle className="text-base">Turnos online</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <Label htmlFor="calcom_url">Enlace de turnos de Cal.com (opcional)</Label>
                <LimitedField id="calcom_url" value={pro.calcom_url} onChange={(v) => setPro((p) => ({ ...p, calcom_url: v }))} limit={P.limits['booking.calcomUrl']} placeholder="https://cal.com/tu-nombre/consulta" invalid={needsCalcomUrl(pro.calcom_url)} describedBy={needsCalcomUrl(pro.calcom_url) ? 'calcom-error calcom-help' : 'calcom-help'} />
                {needsCalcomUrl(pro.calcom_url) && <p id="calcom-error" className="text-xs text-destructive">Tiene que ser una dirección de Cal.com, como https://cal.com/tu-nombre. Se guarda igual, pero hace falta corregirla para publicar.</p>}
                <p id="calcom-help" className="text-xs text-muted-foreground">Pegá el enlace de tu página de reservas. Si lo dejás vacío, tu web no muestra turnos.</p>
              </CardContent>
            </Card>

            <Card id="s-paginas" tabIndex={-1}>
              <CardHeader><CardTitle className="text-base">Páginas propias</CardTitle></CardHeader>
              <CardContent id="pages" tabIndex={-1} className="space-y-3">
                <p className="text-xs text-muted-foreground">Activá las secciones que quieras en una página aparte. Las demás quedan en Inicio. La página «Sobre mí» necesita título y texto.</p>
                {PAGES.map(({ key, label }) => (
                  <div key={key} className="flex items-center justify-between gap-4">
                    <Label htmlFor={`page-${key}`}>{label} en página propia</Label>
                    <Switch id={`page-${key}`} checked={pro.pages[key]} onCheckedChange={(v) => setPro((p) => ({ ...p, pages: { ...p.pages, [key]: v } }))} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}

        {!professional && (
        <Card id="s-horarios" tabIndex={-1}>
          <CardHeader><CardTitle className="text-base">Horarios de atención</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {restaurant
              ? <p className="text-xs text-muted-foreground">Tu web muestra solo los días que completes.</p>
              : <NotPublishedNotice />}
            {DAYS.map(({ key, label }) => (
              <div key={key} className="flex items-center gap-3">
                <Label htmlFor={`hours-${key}`} className="w-24 shrink-0 text-sm font-normal text-muted-foreground">{label}</Label>
                {restaurant ? (
                  <div className="min-w-0 flex-1">
                    <LimitedField id={`hours-${key}`} value={hours[key]} onChange={(v) => setHours((h) => ({ ...h, [key]: v }))} limit={R.limits['schedule[].hours']} placeholder={RESTAURANT_EXAMPLES.hours} />
                  </div>
                ) : (
                  <Input
                    id={`hours-${key}`}
                    value={hours[key]}
                    onChange={(e) => setHours((h) => ({ ...h, [key]: e.target.value }))}
                    placeholder="Ej: 9:00 a 18:00 o Cerrado"
                  />
                )}
              </div>
            ))}
          </CardContent>
        </Card>
        )}

        <Card id="s-titulos" tabIndex={-1}>
          <CardHeader><CardTitle className="text-base">Títulos de las secciones (opcional)</CardTitle></CardHeader>
          <CardContent id="section-titles" tabIndex={-1} className="space-y-4">
            <p className="text-xs text-muted-foreground">Si los dejás vacíos, la web usa un título neutro y no muestra subtítulo.</p>
            {sections.map(({ key, label }) => (
              <div key={key} role="group" aria-label={label} className="space-y-2 rounded-lg border p-3">
                <p className="text-sm font-medium text-foreground">{label}</p>
                <Label htmlFor={`section-${key}-title`}>Título</Label>
                <LimitedField id={`section-${key}-title`} value={titles[key].title} onChange={(v) => setTitles((t) => ({ ...t, [key]: { ...t[key], title: v } }))} limit={L[`sections.${key}.title` as keyof typeof L]} />
                <Label htmlFor={`section-${key}-subtitle`}>Subtítulo</Label>
                <LimitedField id={`section-${key}-subtitle`} value={titles[key].subtitle} onChange={(v) => setTitles((t) => ({ ...t, [key]: { ...t[key], subtitle: v } }))} limit={L[`sections.${key}.subtitle` as keyof typeof L]} />
              </div>
            ))}
          </CardContent>
        </Card>

      </form>

      <SaveBar dirty={isDirty(draft, baseline)} formId="negocio-form" saving={isPending} onDiscard={discard} />
    </div>

    <nav aria-label="En esta página" className="sticky top-0 hidden min-[1240px]:block">
      <p className="px-3 pb-1.5 text-xs font-semibold text-muted-foreground">En esta página</p>
      {cards.map(([id, label]) => {
        const count = missingCards.filter((card) => card === id).length
        return (
          <button key={id} type="button" onClick={() => focusWhenReady(id, 'start')} className="flex min-h-11 w-full items-center justify-between gap-2 border-l-2 border-border px-3 text-left text-sm text-foreground hover:border-primary">
            {label}
            {count > 0 && <span className="whitespace-nowrap text-xs font-semibold text-destructive">{count === 1 ? 'Falta 1' : `Faltan ${count}`}</span>}
          </button>
        )
      })}
    </nav>
    </div>
  )
}

export default function NegocioPage() {
  return <SiteConfigGate>{(siteId, config) => <NegocioForm siteId={siteId} config={config} />}</SiteConfigGate>
}
