<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md — Admin panel — Pylar Labs
Panel donde cada cliente de la agencia edita los datos de SU web (negocio, imágenes, servicios, catálogo, testimonios, redes). Los datos viven en Supabase; la landing es `../template-landing`.

## Stack y estructura
- Next.js 16.5 (App Router) · React 19 · TypeScript 5 · Tailwind 4 · shadcn (`@base-ui/react`, estilo base-nova) · Supabase (`@supabase/ssr`)
- `src/app/admin/*` secciones · `src/app/login` · `src/proxy.ts` (antes middleware; corre en Node.js, es solo una comprobación optimista de sesión) protege `/admin` · `src/lib/supabase/` clientes y `queries.ts` · `src/types/database.ts` tipos de tablas · `src/components/{admin,ui}`
- `docs/constitution.md` principios · `specs/NNN-*/` specs · `MEMORY.md` memoria entre sesiones

## Comandos
- Ejecutar: `npm run dev` (localhost:3000) · Lint: `npm run lint` · Build: `npm run build` (incluye tipos) · Tests: `npm run test` (módulos puros y flujo de publicación con dependencias falsas, sin red ni base) y `npm run test:db` (aislamiento y alta de clientes, contra la base real de `.env.local`; solo escribe en PylarLabs y limpia lo suyo) · Contrato: `npm run contract:sync` regenera lo copiado de `../template-landing`

## Convenciones
- Código en inglés; documentación e interfaz en español. Archivo de referencia del estilo: `src/app/admin/layout.tsx`
- Antes de escribir código de Next.js, leer la guía en `node_modules/next/dist/docs/`.

## Reglas de dominio / trampas conocidas
- `site_id` sale SOLO de `app_metadata` (nunca `user_metadata`, que el usuario puede editar): `useUser` y el alta de clientes. El admin de la agencia es `app_metadata.role = 'admin'` (sin sitio propio), designado fuera del panel con `scripts/set-admin.mjs`.
- Imágenes: bucket `images`, ruta `<site_id>/…`. El cliente edita su `site_config` pero no la crea ni la borra: la crea el alta de clientes (`src/lib/clients/onboarding.ts`); por eso el panel hace `update`, no `upsert`. Al quitar una imagen de la galería, el logo o la imagen principal se borra también su archivo (`src/lib/storage.ts`), siempre DESPUÉS de actualizar la base y solo dentro de la carpeta del sitio; las fotos del catálogo NO se borran porque van en lo publicado y romperían la web hasta volver a publicar.
- Toda acción de servidor (`'use server'`) empieza por `requireAdmin()` (`src/lib/supabase/require-admin.ts`) si la llama la agencia, o por `requireSiteUser()` (`src/lib/supabase/require-site-user.ts`) si la llama el cliente sobre SU sitio: se puede llamar por fuera de la interfaz. Las de cliente NO reciben el sitio como parámetro (sale de la sesión). La decisión vive en funciones puras (`src/lib/auth/guards.ts`) y un test (`server-action-guards`) exige la guarda correcta como primera sentencia de TODA acción exportada: una acción nueva sin guarda rompe `npm run test`. La clave de servidor solo se usa en archivos `server-only` (`src/lib/supabase/admin.ts`, `src/lib/publish/server-deps.ts`) y scripts locales.
- `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN`, `VERCEL_TOKEN` (y `VERCEL_TEAM_ID`) solo en el servidor: jamás en código de cliente, jamás con prefijo `NEXT_PUBLIC_` ni en git; `.env.local` no se sube. El enlace de despliegue de cada sitio vive en `site_deploy`, nunca en el navegador. Datos personales y claves: privados.
- El aislamiento entre clientes lo garantizan las políticas RLS de Supabase por `site_id`, no el frontend: toda tabla nueva lleva RLS.
- Las tablas son `site_config`, `gallery`, `services`, `products`, `testimonials` (editables por su cliente) y `site_deploy` (solo de servidor: RLS sin políticas y permisos revocados a `anon` y `authenticated`). Lo que guarda el panel debe poder mapearse al contrato de datos de su template (`../template-<template>/docs/site-schema.md`; la versión de cada uno está en `contract.generated.ts`); no cambiar su forma sin preguntar.
- Publicar: guardar NO despliega; la pantalla `/admin/publicar` arma el archivo, lo valida y hace commit a `src/content/site.data.json` del repo de la web (`src/lib/publish/`). Los datos de entrega por sitio (repo, rama, proyecto de Vercel, enlace) los carga el alta (`src/lib/clients/web.ts`, reintentable con «Crear web»); a mano, `node --env-file=.env.local scripts/set-site-deploy.mjs <site_id> --repo o/n …`. `SITE_REPOS_PRIVATE=true` (solo servidor) crea privados los repositorios de las webs nuevas; si falta, públicos.
- Los campos de URL (redes sociales, botones del inicio) guardan la URL http/https completa que exige el contrato: el panel avisa mientras se escribe (`needsFullUrl`) y recorta espacios, pero no convierte usuarios en URLs ni bloquea el guardado; el validador de la publicación juzga el resto.
- `src/lib/contract/contract.generated.ts` (mapa `CONTRACTS` por template, alias `CONTRACT` = landing) y `src/lib/contract/vendor/<template>/` + `vendor/index.ts` (mapa `VALIDATORS` por template) se generan con `npm run contract:sync` desde `../template-<template>` (lista `TEMPLATES` en `scripts/sync-contract.mjs`; hoy los cuatro): no se editan a mano (un test falla si se desactualizan).
- Borrar clientes (spec 006, `src/lib/clients/delete.ts`): orden usuarios → archivos de `<site_id>/` → fila de `site_config` al final (la cascada borra lo demás); se detiene en el primer fallo y es reintentable. No despublica ni borra repositorio ni proyecto de despliegue, y nunca borra administradores. La lectura de `site_deploy` se inyecta desde `src/lib/clients/server-deps.ts` (`server-only`). Pruebas: `confirm-name` (en `test`) y `borrar` (en `test:db`, prefijo `zz-borrar-`, no ejecutar dos `test:db` a la vez).
- Template por sitio (`site_config.template`: `landing` | `portfolio` | `profesional` | `restaurante`): lo fija el alta con service role; un trigger rechaza cambiarlo desde `anon`/`authenticated` (también al admin con sesión). Cambiarlo después exige una acción de servidor con service role.
- Migraciones (`supabase/migrations/`): solo se aplican con aprobación explícita; aditivas siempre que se pueda, idempotentes y con la reversa documentada en comentarios. Las que borran datos o columnas van aparte.
- Entornos (decisión del usuario, 2026-11-26): el proyecto Supabase **PylarLabs** (`eplnsjdvjawwijokoerk`), el panel desplegado en Vercel y los repos `zz-*` son el entorno de DESARROLLO y PRUEBAS; no hay producción real todavía. `test:db` corre contra PylarLabs a propósito. Al salir a producción se crea una base NUEVA con `supabase/baseline/01-esquema-base.sql` (las cinco tablas no salen de las migraciones) más todas las migraciones en orden de fecha, con proyecto, claves, variables de Vercel y tokens propios.

## Protocolo ODD (Organic Driven Development)
ODD corre en cada petición, sin que la persona pida un flujo, un plan ni un seguimiento. Pide el resultado; el agente decide la ruta más pequeña que sirva.
1. **Autorizar**: ¿la petición autoriza un cambio? Explicar, investigar o proponer es solo lectura.
2. **Explorar** el código y los requisitos, en proporción a la petición.
3. **Resolver incertidumbre**: investigar solo una duda concreta; pedir como máximo un desafío independiente a una premisa de alto riesgo sin probar; preguntar solo decisiones que son de la persona (una a una). Si ya no queda decisión humana, seguir sin preguntar.
4. **Clasificar**: *pequeña* = se entiende, riesgo contenido y se retoma con la petición + `git diff`. *Grande* = falla ese test. Nº de archivos, comandos o tests nunca decide.
5. **Seguir antes de la primera escritura** (solo grande): crear `odd/tasks/<feature>.md` desde `odd/tasks/_template.md` y decir en una línea cuántas tareas tiene. Lo pequeño no crea artefactos.
6. **Implementar tarea a tarea**: test primero cuando existe un test determinista ejecutable y un resultado esperado claro (RED → GREEN → REFACTOR); si no, explicar la excepción y correr checks funcionales. Un test RED por regla pedida, más un test por comando/opción existente que se toque probando que su comportamiento previo sigue igual; ningún caso extra. `[x]` solo con prueba observada.
7. **Cerrar**: informar el resultado verificado, cada check fallido o pendiente, y el siguiente paso.

### Documento de feature (`odd/tasks/<feature>.md`)
Orden fijo: cabecera corta · `## Specs` (`S#` con las cadenas exactas de la persona, ejemplos y checks) · `## Tasks` (una línea: ID, `S#`, riesgo, ruta, commit) · `## Verification` · `## Known environmental failures` · `## Log` (siempre último; `L1` = petición original literal). Los subagentes lo reciben **por referencia** (ruta + su tarea + sus `S#`), nunca parafraseado, y lo leen hasta `## Log`. Un cambio de requisito reescribe solo la spec afectada y reabre solo su tarea. Los hallazgos no amplían el alcance por sí solos.
Al retomar: leer el documento entero, reconciliarlo con `git log`/`git diff` y con `MEMORY.md`; si algo no cuadra, conservar ambas versiones y decirlo.

### Tamaño, commits y entrega
- ~400 líneas cambiadas por tarea es una heurística de planificación, no un tope: la unidad más pequeña coherente con sus tests y docs. Nunca partir ni comprimir artificialmente.
- Un commit por unidad de trabajo en la rama de la feature (rama nueva si estás en `main`), Conventional Commits. Una unidad de **riesgo alto** va en su propio commit. El documento anota el commit de cada tarea.
- Commit, push, PR y merge son decisiones separadas: nunca por iniciativa del agente.

### Riesgo y verificación
- **passive** (docs, comentarios): lectura de comprobación. **medium** (cambio normal con tests focalizados): el implementador corre `## Verification` y reporta `<comando>: <resultado>`. **high** (datos que no se pueden reconstruir, seguridad, contratos que otros consumen, concurrencia, entrega/entorno, o sin test que detecte regresión): además, UN `reviewer` independiente sin el contexto del implementador.
- El revisor independiente solo por riesgo alto nombrado; nunca por tamaño o por qué modelo escribió.
- El padre repite un comando reportado antes de entregar. Un fallo reportado se reproduce antes de decidir que «ya funciona».
- Bloqueos del revisor: una tanda de corrección que arregle todos, un recheck solo de esos; un hallazgo nuevo no gana otra vuelta. Si siguen abiertos, la unidad queda `partial` nombrando la decisión humana.

### Continuidad
Una petición autorizada sigue avanzando: hijo pendiente, check que falta o bloqueo reportado no la convierten en pregunta. Solo paran: decisión humana real, «para» explícito, acción denegada o sin consentimiento, límite agotado, o fallo sin ruta permitida (se reporta como incompleto; lo independiente sigue). Prueba que falta impide *afirmar* que está hecho, no seguir con trabajo independiente. Nunca declarar un pass inventado.

### Delegación
Trabajar en línea por defecto. Delegar solo con razón nombrada: un mapa de exploración que necesito para decidir, escritores paralelos sobre archivos disjuntos (cada uno con su código, tests y docs), el respaldo de contexto en sesión larga, o verificación independiente de riesgo alto. El nº de archivos nunca decide. Un subagente empieza de cero (lee 1-2 min antes de escribir): no partir una conducta en escritores de test/docs/código.

## Forma de trabajar
- ANTES DE TODO: ejecuta `node scripts/check-setup.mjs`. Si falla, corre `/init-project` y no escribas código hasta que pase.
- Lee `docs/constitution.md` y la spec activa antes de tocar código. Cambio no trivial: planifica primero y espera aprobación; cambios pequeños y revisables.
- Al terminar explica qué cambiaste, cómo lo verificaste y decisiones tomadas por tu cuenta. Nada va a GitHub sin aprobación explícita.

## Memoria
- Al empezar, lee `MEMORY.md`; al terminar una tarea, actualízalo. Máximo ~50 líneas.
- Si algo es regla permanente, propón moverlo a `AGENTS.md`. Nunca guardes datos sensibles.

## Límites
- ✅ Siempre: actualizar `MEMORY.md`; correr `npm run lint` y `npm run build` antes de dar algo por hecho.
- ⚠️ Pregunta antes: dependencias nuevas, archivos fuera de la spec, cambios de esquema de Supabase o de la forma de los datos.
- 🚫 Nunca: implementar algo fuera de la spec activa; subir secretos; avanzar con lint o build en rojo.

## Verificación
- `npm run lint` y `npm run build` sin errores; `npm run test` y `npm run test:db` en verde. (El build puede fallar a veces al descargar Google Fonts: reintentar antes de investigar.)
- UI: MCP Chrome DevTools: abrir `npm run dev`, entrar con un usuario de prueba, recorrer cada sección de `/admin`, guardar y comprobar el cambio; consola sin errores y vista móvil 375 px (`emulate` con `375x812x2,mobile,touch`).

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
