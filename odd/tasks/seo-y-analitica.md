# ODD seo-y-analitica
Estado: parte 1 en curso; parte 2 decidida a medias, sin tareas · Rama: `feature/seo` en cada template · Entrega: ask-on-risk
Siguiente paso: confirmar la variable del dominio en Vercel (L3) y T1-T4 en paralelo, un escritor por repo.

Contexto: R9 del roadmap. Repos hermanos de `admin-panel`: `template-landing`, `template-portfolio`, `template-profesional`, `template-restaurante` (Astro 7.5, estáticos, sin código compartido). Hoy tienen título, descripción e idioma; les falta todo lo demás. La parte 1 NO cambia el contrato de datos (`site.schema.ts`, `SCHEMA_VERSION`, `site.data.json`): si cambiara, el panel dejaría de publicar en las webs sin actualizar.

## Specs
- S1: al compartir un enlace salen `og:title`, `og:description`, `og:type`, `og:locale`, `og:site_name` y `twitter:card`; con dominio conocido, además `og:url`; con foto principal, `og:image` absoluta (y `og:image:alt` si el contrato trae texto alternativo). Sin foto (landing) no hay `og:image` ni una inventada, y la tarjeta es `summary`.
- S2: el dominio sale del entorno de build de Vercel, sin que nadie lo cargue. Con dominio: `canonical` por página, `sitemap.xml` con todas las páginas que existen y `robots.txt` que lo enlaza. Sin dominio (build local): se omite todo lo que exige URL absoluta, sin fallar ni inventar un dominio, y `robots.txt` sale sin línea de sitemap. Las URLs llevan la misma barra final que los enlaces reales de cada template.
- S3: datos para Google en JSON-LD, solo con lo que el contrato trae y sin inventar nada: landing `LocalBusiness`, portfolio `Person`, profesional `ProfessionalService`, restaurante `Restaurant` (con la URL del menú si tiene página propia). Los horarios son texto libre: NO se convierten a `openingHours`. Los textos del cliente no pueden cerrar el `<script>`: se escapa `<`.
- S4: en profesional y restaurante cada página tiene título propio; la descripción puede ser la común si no hay otra en los datos.
- S5: nada cambia a la vista, el contrato no cambia, sin dependencias nuevas y sin JavaScript en el navegador. Todo texto fijo nuevo va en los tres idiomas donde el template guarda los suyos. Check: los tests, `astro check` y build del repo en verde, con las expectativas existentes intactas.
- S6 (parte 2, sin tareas aún; persona, literal: «con aviso de cookies»): Google Analytics 4 y Meta Pixel opcionales; no se carga nada de ellos hasta que el visitante acepta. Los identificadores los carga la agencia, desde el plan Catálogo. Cambia el contrato: coordinar panel y webs.

## Tasks
- [ ] T1 (S1, S2, S3, S5) riesgo:medium ruta:paralela {archivos: ../template-landing} commit: —
- [ ] T2 (S1, S2, S3, S5) riesgo:medium ruta:paralela {archivos: ../template-portfolio} commit: —
- [ ] T3 (S1-S5) riesgo:medium ruta:paralela {archivos: ../template-profesional} commit: —
- [ ] T4 (S1-S5) riesgo:medium ruta:paralela {archivos: ../template-restaurante} commit: —
- [ ] T5 (S1-S5) riesgo:high ruta:delegada {archivos: ninguno} commit: —  — un reviewer para los cuatro (textos del cliente dentro de un script; lo publican todas las webs) y comprobación en una web de prueba, que necesita aprobación para subir.

## Verification
- En cada repo: los scripts de test, tipos y build de su `package.json`, con y sin el dominio simulado en el entorno.

## Known environmental failures
- El build puede fallar al descargar fuentes: reintentar una vez.

## Log
- L1 (persona, 2026-12-23): «cuando termine la prueba, hacé el commit y seguí»; después, «con aviso de cookies, seguí con la parte 1».
- L2 (decisiones del agente, informadas a la persona): la parte 1 sale en todos los planes, también Esencial, aunque Notion promete Open Graph y Schema.org desde Catálogo; la imagen compartida es la foto principal; landing queda sin imagen; sitemap a mano, sin `@astrojs/sitemap`. Mapa de los cuatro repos: Explore, 2026-12-23.
- L3 (duda resuelta, researcher con docs de Vercel y Astro): `VERCEL_PROJECT_PRODUCTION_URL` existe en el build, sin `https://`; es el dominio propio más corto o, si no hay, el `*.vercel.app`. En `astro.config.mjs`: `const h = process.env.VERCEL_PROJECT_PRODUCTION_URL` y `site: h ? \`https://${h}\` : undefined`; sin ella, `Astro.site` es `undefined`. Sitemap y robots con endpoints estáticos (`src/pages/sitemap.xml.ts`, `robots.txt.ts`, `GET({ site })`). Al cambiar de dominio hay que volver a desplegar. Requiere «Enable access to System Environment Variables» en el proyecto (activo por defecto en los nuevos, según un changelog de 2020; sin confirmar para los creados por API). Vercel pone `noindex` en vistas previas, no en el `*.vercel.app` principal.
- L4 (decisión del agente): el dominio principal de cada cliente es el que va sin `www` (gana por ser más corto), sin variable extra. Si algún cliente usa `www` como principal, el canonical apuntaría a una dirección que redirige: agregar entonces una variable por proyecto.
- L6 (T1-T4 escritas, 2026-12-23, ramas `feature/seo`, sin commit): implementers, tests/tipos/build en verde con y sin dominio: landing 864, portfolio 845, profesional 940, restaurante 1210. Sin dominio el sitemap es un `urlset` vacío que robots no enlaza. A unificar tras el reviewer: `og:locale` `es_AR` (hoy `es_ES` en landing, portfolio y restaurante). En portfolio hay dos notas previas sin commit (`MEMORY.md`, `mejora-diseno.md`) que NO van en el commit de SEO. Reviewer en curso.
- L7 (reviewer, 2026-12-23): LISTO en los cuatro, sin altas; textos hostiles no inyectan nada; `<body>` idéntico con y sin dominio. Media (cobertura): nada fallaba al borrar las etiquetas del `.astro` → comprobación mínima en `check-dist`, en curso junto con `es_AR` y los commits. Bajas aceptadas: la variable con esquema a mano daría URLs rotas (Vercel la entrega sin esquema); cuatro defensas redundantes sin test. Previo: `check-dist` de restaurante da falsos problemas si un título o alt lleva `<` o `>`. Para T5: probar con foto JPG o PNG, porque las redes no suelen mostrar SVG.
- L5 (persona): «cuando estén los cuatro templates, hacé los commits». Commits locales, uno por repo, después del reviewer; sin push.
