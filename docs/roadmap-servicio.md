# Roadmap del servicio — Pylar Labs (2026-12-17)

Fuentes: Notion «Pylar Labs — Hub central» y «Roadmap operativo» (alcance v2: landings con catálogo sin carrito, sin IA), `MEMORY.md` y `package-lock.json` de los cinco repos. Es una propuesta: no está aprobado.

## 1. Estado actual

| Repo | Astro (lock) | Contrato | Estado |
|---|---|---|---|
| template-landing | **7.4.12** | 2.3 | Terminado. PR #16 con Astro 7.5.2, CI verde, **sin merge** |
| template-profesional | **7.4.12** | 1.0 | Terminado. PR #1 con Astro 7.5.2, CI verde, **sin merge** |
| template-restaurante | 7.5.2 | 1.1 | Feature 007 Negocio+ terminada; docs 008/009 sin commit |
| template-portfolio | 7.5.2 | 1.0 | Terminado + rediseño mergeado; bug «recuadro blanco» abierto; 4 avisos moderados de `npm audit` |
| admin-panel (Next 16.2) | — | solo landing 2.3 | Specs 001-006 hechas; desplegado en `*.vercel.app` (entorno de pruebas) |

## 2. Brechas entre Notion y lo construido

1. **El panel solo sabe publicar la landing (2.3).** Restaurante, profesional y portfolio tienen contratos propios (menú, horarios, galería, `booking`, `education`/`experience`, CV, páginas). Hoy un cliente de esos tres templates no se puede editar ni publicar desde el panel.
2. **Planes sin reflejo en el sistema.** Esencial/Catálogo/Negocio+ fijan límites (20/50 productos, 1/3/5 páginas, panel como add-on en Esencial) que no existen en el panel ni en `site_config`. Restaurante ya tiene `plan` en su contrato; los otros no.
3. **Lo prometido en el plan Catálogo no está en ningún template:** GA4, Meta Pixel, Open Graph, Schema.org, sitemap/Search Console (no hay rastro en `src/`). Tampoco el feed de Instagram de Negocio+.
4. **«Formulario → email» (Resend)** del plan Esencial: los templates lo reemplazaron por WhatsApp (restaurante quitó el formulario; landing descarta lo escrito). Hay que decidir: cambiar la oferta o implementarlo.
5. **Alta de un sitio nuevo a mano:** crear repo desde el template, proyecto de Vercel y `set-site-deploy.mjs`. Notion lo prevé con n8n (flujo 6) y deploy hook; el panel ya no usa deploy hook sino commit a `site.data.json`.
6. **Dominios:** `admin.pylarlabs.com` y el dominio de cada cliente sin configurar; el plan Hobby de Vercel no permite uso comercial y obliga a repos públicos.
7. **Producción:** no existe; hoy todo es entorno de pruebas (base PylarLabs, SMTP de Supabase, tokens sin rotar).
8. **Operación (n8n, Tally, facturación, postventa, uptime):** todo pendiente en Notion.
9. **Notion desactualizado:** dice `user_metadata` (el panel usa `app_metadata`, correcto), deploy hook desde el panel y templates que leen Supabase en el build; también marca chatbot «Crítica» y e-commerce «hecho».

## 3. Roadmap propuesto

**Fase 0 — Higiene (horas)**
- Mergear PR #16 (landing) y PR #1 (profesional) → los cuatro en Astro 7.5.2.
- Commitear docs 008/009 de restaurante; revisar `npm audit` de portfolio/profesional; cerrar el «recuadro blanco» de portfolio.
- Actualizar Notion con el flujo real (app_metadata, publicar = commit del JSON).

**Con ODD (revisado 2026-12-17):** ya no hay `/spec` → `/plan` → `/tasks`. Lo pequeño se hace directo y sin artefactos; lo grande lleva `odd/tasks/<feature>.md` en el repo que toca (`specs/` queda como historial). El riesgo decide si hay reviewer independiente (solo `high`), no el tamaño.

**Fase 0** = cambios pequeños, sin documento: merges riesgo medium, docs passive, audit solo informe. Recuadro blanco de portfolio: espera la respuesta de la persona. Notion: se proponen los cambios, no se escriben sin OK.

**Fase 1 — Panel multi-template** · GRANDE · riesgo high (contrato que consumen otros + migración)
- Un solo `odd/tasks/panel-multi-template.md` en admin-panel, con un `S#` por template (no cinco specs).
- Tareas en orden: template y plan por sitio (`site_config.template`, `site_config.plan`; migración aditiva) → `contract:sync` de los cuatro templates → armador de `site.data.json` por template → secciones del panel por template (menú y horarios/ubicación; Cal.com, formación y experiencia, páginas; CV y proyectos), ocultando las que no usa → límites por plan (aviso, y en el validador).
- Decisión de la persona antes de empezar: un template a la vez (¿restaurante primero?) o los tres juntos.

**Fase 2 — Lo que vende el plan Catálogo** · una feature GRANDE por template · medium · escritores en paralelo, uno por repo
- SEO común: Open Graph, Schema.org (`LocalBusiness`/`Restaurant`/`Person`), `sitemap.xml`, `robots.txt`.
- Analítica opcional por datos: GA4 y Meta Pixel (con IDs en el contrato).
- Decisiones de la persona: formulario → email (Resend) o quitarlo de la oferta; feed de Instagram en Negocio+ sí/no.

**Fase 3 — Alta automática de un sitio** · GRANDE · high (entrega/entorno)
- Desde el panel (acción de admin) o desde n8n: crear repo desde el template (API de GitHub), proyecto de Vercel, fila de `site_deploy`, invitar al cliente. Reutiliza `onboarding.ts`.
- Baja: hoy no despublica ni archiva el repo (spec 006); definir la política de no renovación.

**Fase 4 — Salir a producción** · GRANDE · high (las decisiones diferidas)
- Supabase nueva (línea base + migraciones), SMTP propio (Resend), dominio `admin.pylarlabs.com`, Vercel Pro (repos privados y uso comercial), tokens nuevos, dominios de clientes (DNS a Vercel).
- Prueba de punta a punta con un cliente ficticio de cada template.

**Fase 5 — Operación y venta (fuera del código)**
- Brief en Tally, flujos n8n 1-10 (Notion, Drive, bienvenida, preview, entrega, postventa), monitoreo de uptime, contrato y términos, sitio propio y demos, primer cliente.

**Fase 6 (después) —** add-ons de IA, Google Business, más idiomas.

## 4. Cómo funciona el servicio (objetivo)

```mermaid
flowchart TD
  subgraph Venta
    A[Captación: referidos, Instagram, LinkedIn, Ads] --> B[Llamada de descubrimiento]
    B --> C[Brief en Tally]
    C --> D[n8n: Notion Clientes + Drive + deadline + email de bienvenida]
    D --> E[Cobro inicial]
  end

  subgraph Alta["Alta del sitio (Fase 3)"]
    E --> F[Admin en el panel: alta de cliente<br/>template + plan]
    F --> G[GitHub: repo desde template-*]
    F --> H[Vercel: proyecto + dominio]
    F --> I[Supabase: site_config + site_deploy]
    F --> J[Invitación por email al cliente]
  end

  subgraph Edicion["Edición y publicación"]
    J --> K[Cliente en admin.pylarlabs.com<br/>edita negocio, catálogo, imágenes]
    K -->|guardar| L[(Supabase<br/>RLS por site_id · bucket images)]
    K -->|Publicar| M[Panel arma site.data.json<br/>y valida con el contrato del template]
    M -->|commit| N[Repo del cliente]
    N -->|push| O[Vercel build Astro]
    O -->|READY| P[Web del cliente en su dominio]
    O -.estado.-> M
  end

  subgraph Entrega["Entrega y postventa"]
    P --> Q[Preview + 1-2 rondas de revisión]
    Q --> R[n8n: cobro final, guía PDF + Loom]
    R --> S[Postventa d+7 reseña · d+14 visitas · d+30 mantenimiento · d+90 referidos]
    S --> T[Mantenimiento<br/>hosting y uptime]
    T --> K
  end
```
