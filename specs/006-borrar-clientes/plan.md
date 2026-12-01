# Plan 006 — Borrar un cliente desde el panel
> El CÓMO. Debe cumplir `docs/constitution.md` y cubrir todos los RF de `spec.md`.

## Decisiones a aprobar antes de implementar
1. **Proyecto de despliegue: se muestra su identificador, no su nombre.** La spec (RF-2, RF-7) pide «el nombre del repositorio y del proyecto de despliegue», pero la base solo guarda el repositorio (`propietario/nombre`) y el **identificador** del proyecto de Vercel (`prj_…`), no su nombre. Obtener el nombre exigiría llamar a la API de Vercel desde el borrado (más superficie, más fallos posibles). **Recomendación:** mostrar el identificador rotulado «proyecto de despliegue (id)»; sirve para encontrarlo en el panel de Vercel. Si se aprueba, la spec se ajusta con una palabra («identificador»).
2. **Textos literales del diálogo** (la spec dejó su redacción para este plan), en «Textos de la interfaz» más abajo.
3. **Archivo propio `delete.ts`** en vez de crecer `onboarding.ts` (ya tiene 147 líneas); `onboarding.ts` solo exporta `allUsers` y suma dos campos a la lista.

## Enfoque técnico
- **Lógica pura con dependencias inyectadas**, igual que el alta: `deleteClient(admin, siteId, opts)` recibe el cliente de administración (clave de servidor) y puede probarse desde Node con fallos simulados. No depende de Next.
- **Orden fijo y reintentable** (RF-5): (0) validar el id y comprobar que el sitio existe, y leer los datos de entrega; (1) buscar los usuarios con ese `site_id` en `app_metadata` y, si alguno es administrador, parar sin borrar nada; (2) borrar esos usuarios; (3) borrar todos los archivos de `<site_id>/` recorriendo subcarpetas con paginación; (4) borrar la fila de `site_config` (la base borra en cascada `gallery`, `services`, `products`, `testimonials` y `site_deploy`). Cada paso es idempotente: lo que ya no existe no es error, así que un reintento completa lo que falta (RF-8, RF-10).
- **Se detiene en el primer fallo** (RF-6) y devuelve `left`: lista legible de lo que quedó (usuarios, archivos, datos del negocio), con el mismo formato que usa el alta.
- **La fila va al final** a propósito: mientras quede algo pendiente, el cliente sigue en la lista y el mismo botón reintenta (RF-9). No hace falta una tabla de estado ni marcas nuevas.
- **Sin migración ni cambio de esquema**: el borrado en cascada ya existe en las cinco tablas hijas y en `site_deploy` (línea base y migración). Sin dependencias nuevas.
- **Confirmación como función pura aparte** (`confirm-name.ts`) para poder probarla sin interfaz y para que el navegador no importe código de servidor.
- **Acción de servidor `deleteClientAction(siteId)`**: `requireAdmin()` primero, recibe SOLO el id del sitio (RF-8, RF-14). El test estructural de guardas (spec 005/T14) ya la cubre automáticamente.
- **Datos de entrega para el aviso (RF-2, RF-7):** la lista de clientes (que ya se pide al servidor) suma `repo` y `projectId` leídos de `site_deploy` solo para el administrador. NUNCA se leen ni se envían `deploy_hook` (el enlace) ni claves ni los datos publicados. En el borrado, el servidor los lee otra vez ANTES de borrar y los devuelve en el resultado de éxito, para que el aviso final no dependa de datos ya borrados.
- **Alternativas descartadas:** borrar la fila primero y el resto después (deja restos sin fila y sin forma de reintentar desde la lista); una función de base de datos que lo borre todo en una transacción (no alcanza a Auth ni a Storage); reintento automático dentro de la acción (más tiempo de espera y más lógica; el administrador ya puede reintentar).

## Archivos a crear / modificar
| Archivo | Cambio |
|---|---|
| `src/lib/clients/confirm-name.ts` (nuevo) | Funciones puras: `expectedConfirmation(name)` (devuelve el nombre, o `eliminar` si está vacío) y `confirmationMatches(typed, expected)` (ignora mayúsculas, espacios en los extremos y repetidos, normaliza la forma de las letras acentuadas; las tildes cuentan; nunca coincide con vacío). |
| `src/lib/clients/delete.ts` (nuevo) | `deleteClient(admin, siteId, { pageSize? })` y el tipo `DeleteResult` (`deleted` con `repo` y `projectId`, `not_found`, `blocked_admin`, `failed` con `left`). Valida el id (solo letras, números, punto, guion y guion bajo; nunca vacío, `.` ni `..`), recorre `<site_id>/` con paginación, borra por lotes y comprueba que cada ruta empiece por `<site_id>/` antes de borrarla. `pageSize` configurable solo para poder probar la paginación sin subir cientos de archivos. |
| `src/lib/clients/onboarding.ts` | Exportar `allUsers`; `ClientRow` suma `repo` y `projectId` (`string \| null`); `listClients` lee de `site_deploy` solo `github_repo` y `vercel_project_id`. Resto sin cambios. |
| `src/app/admin/clientes/actions.ts` | `deleteClientAction(siteId)`: `requireAdmin()` primero; convierte el id a texto; llama a `deleteClient(createAdminClient(), id)`. |
| `src/app/admin/clientes/page.tsx` | Botón «Eliminar» por fila; diálogo de confirmación; estados (cliente a borrar, texto escrito, borrando, error y restos, nota de «quedan por borrar a mano»); quita la fila de la lista al terminar aunque falle la recarga; limpia el cliente activo si coincide (`useActiveSite().clear()`); recarga la lista tras éxito, fallo y «ya no existe». |
| `scripts/tests/confirm-name.test.mjs` (nuevo) | Test puro de RF-3 y RF-4. |
| `scripts/tests/borrar.test.mjs` (nuevo) | Test contra la base de desarrollo (prefijo propio `zz-borrar-`, misma guarda de host que el alta, limpieza propia). |
| `package.json` | Registrar `confirm-name` en `test` y `borrar` en `test:db`. |
| `AGENTS.md`, `MEMORY.md` | Ver «Actualizaciones previstas». |

No se toca: esquema, migraciones, RLS, contrato de `template-landing`, `proxy.ts`, ni las pantallas de los clientes.

## Modelo de datos / interfaces
Sin cambios de esquema (compatibilidad total hacia atrás).

```
ClientRow  (existente) + repo: string | null + projectId: string | null

DeleteResult =
  | { status: 'deleted'; repo: string | null; projectId: string | null }
  | { status: 'not_found'; message: string }            // no existe (o id inválido)
  | { status: 'blocked_admin'; message: string }        // un usuario asignado es administrador
  | { status: 'failed'; message: string; left: string[] } // lo que quedó sin borrar

deleteClientAction(siteId: string): Promise<DeleteResult>
```

## Textos de la interfaz (para aprobar; voseo, como el resto del panel)
- **Botón de la fila:** «Eliminar».
- **Título del diálogo:** «Eliminar cliente».
- **Descripción:** «Vas a eliminar a «{nombre}» ({email, o «sin usuario»}). Se borran su usuario de acceso, sus imágenes y todos sus datos. No se puede deshacer.»
- **Aviso (siempre visible):** «Esto NO despublica su web ni borra su repositorio ni su proyecto de despliegue, y los datos ya publicados siguen en el repositorio. Si borrás el cliente con la web en línea, sus imágenes pueden dejar de verse.»
- **Si tiene datos de entrega:** «Repositorio: {repo} · Proyecto de despliegue (id): {id}. Tendrás que borrarlos a mano.»
- **Campo:** etiqueta «Para confirmar, escribí «{nombre}»» (o «escribí «eliminar»» si no tiene nombre).
- **Botones:** «Cancelar» y «Eliminar cliente» (destructivo, deshabilitado hasta coincidir y mientras trabaja; durante el trabajo dice «Eliminando…»).
- **Éxito:** aviso «Cliente «{nombre}» eliminado»; si tenía repositorio o proyecto, una nota que queda hasta cerrarla: «Quedan por borrar a mano: repositorio {repo}, proyecto de despliegue (id) {id}. Su web publicada sigue en línea.» con botón «Entendido».
- **Ya no existe:** «Ese cliente ya no existe.» (y la lista se actualiza).
- **Usuario administrador:** «Uno de los usuarios de este sitio es administrador, así que no se borró nada.»
- **Fallo a medias:** «No se pudo terminar de eliminar al cliente. Quedó sin borrar:» + lista + «Podés volver a elegir Eliminar para reintentar.» El texto escrito se vacía (se vuelve a confirmar, RF-10).
- **Lista que no se pudo recargar:** se mantiene el aviso de éxito y se muestra el error de lista que ya existe.

## Mapa RF → implementación → test
| RF | Dónde se implementa | Test que lo verifica |
|---|---|---|
| RF-1 | `page.tsx` (botón por fila, visible solo para administradores: la página ya los exige) | Demo manual (navegador) |
| RF-2 | `page.tsx` (diálogo) + `listClients` (repo, id de proyecto) | `borrar`: la lista trae repo e id y NO el enlace de despliegue; demo manual del diálogo |
| RF-3 | `confirm-name.ts` + `page.tsx` (botón habilitado solo si coincide) | `confirm-name`: mayúsculas, extremos, espacios repetidos, forma de la letra acentuada, tildes distinguen, vacío nunca coincide; demo manual |
| RF-4 | `expectedConfirmation` + `page.tsx` | `confirm-name`: nombre vacío o de espacios → `eliminar`; demo manual |
| RF-5 | `delete.ts` (orden usuario → archivos → fila) | `borrar`: borra usuario, archivos de varias subcarpetas, fila e hijas (galería, servicios, catálogo, testimonios, entrega); el orden se comprueba con fallos inyectados en cada paso; paginación con `pageSize` chico |
| RF-6 | `delete.ts` (corta en el primer error y arma `left`) | `borrar`: falla el borrado del usuario, de los archivos o de la fila; los pasos siguientes no corren y `left` lo dice |
| RF-7 | `delete.ts` (lee la entrega antes de borrar y la devuelve) + `page.tsx` (aviso y nota) | `borrar`: devuelve repo e id (o `null` sin entrega); demo manual del aviso |
| RF-8 | `delete.ts` (todo acotado al id; ruta verificada con el prefijo) | `borrar`: otro cliente (usuario, archivos y filas) y un administrador quedan idénticos antes y después; ids inválidos (`..`, con barra, vacío) no tocan nada |
| RF-9 | Orden de pasos (la fila al final) + `listClients` («sin usuario») | `borrar`: tras un fallo, el cliente sigue en `listClients`, sin usuario si ya se borró |
| RF-10 | Idempotencia de cada paso + `page.tsx` (vacía lo escrito tras fallar) | `borrar`: reintento tras cada tipo de fallo completa y deja todo borrado; demo manual (vuelve a pedir el nombre) |
| RF-11 | `delete.ts` (`not_found`) + `page.tsx` (recarga) | `borrar`: id inexistente → `not_found` y nada más cambia; demo manual |
| RF-12 | `delete.ts` (revisa roles antes de borrar nada) | `borrar`: usuario administrador asignado al sitio → `blocked_admin`, nada borrado |
| RF-13 | `page.tsx` (`clear()` si el activo coincide) | Demo manual (elegir un cliente, volver, borrarlo y ver que ya no hay activo) |
| RF-14 | `actions.ts` (`requireAdmin()` primera sentencia) | `server-action-guards` (ya existente, la cubre sola) + `isAdminUser` probado; rechazo sin sesión por el test estructural |
| RF-15 | `delete.ts` (sin bloqueos ni comprobaciones de uso) | `borrar`: sitio con `site_deploy` en estado «publicando» se borra igual |
| RF-16 | Ausencia a propósito: no se crea tabla ni registro | Revisión de la lista de archivos del cambio (no hay migración ni tabla) |
| RF-17 | `page.tsx` (botón deshabilitado y «Eliminando…») + idempotencia de `delete.ts` | `borrar`: dos borrados simultáneos del mismo cliente terminan sin restos (uno `deleted`, el otro `deleted` o `not_found`); demo manual del botón |

## Riesgos y casos límite
- **Tiempo de la acción en el hosting.** Un borrado con muchos archivos puede tardar y chocar con el límite de duración de la función. Mitigación: los pasos son reintentables y la fila va al final, así que un corte deja el cliente en la lista y se reintenta. Antes de implementar se leerá la guía de Next sobre la duración máxima de las acciones de servidor y se decidirá si hace falta fijarla (no se asume nada de memoria).
- **Fallo del listado de archivos.** Si la API de Storage devuelve error al listar, se trata como fallo del paso 3 (no como carpeta vacía): nunca se avanza a borrar la fila con archivos sin listar.
- **Carpetas vacías y marcadores.** Storage puede mostrar marcadores de carpeta como archivos; se borran como cualquier otro. Una carpeta inexistente cuenta como paso sin nada que borrar.
- **Ids antiguos sin formato UUID** (los de prueba como `zz-verif-a`): el validador del id los acepta; rechaza lo que pueda salir de la carpeta del sitio.
- **El borrado usa privilegios de servidor (sin RLS).** El aislamiento se protege con tres capas: el id llega ya validado, cada ruta de archivo se comprueba contra el prefijo antes de borrar, y los usuarios se filtran por `app_metadata.site_id` igual al sitio elegido. Y se prueba comparando antes y después a otro cliente y a un administrador (principio 3).
- **Cliente con sesión abierta / publicación en curso:** aceptado por la spec (límites documentados); no se agrega código.
- **Restos sin fila:** fuera de alcance por la spec; no se tocan.
- **Privacidad (principio 4):** el diálogo advierte que los datos publicados siguen en el repositorio público; la lista solo gana el nombre del repositorio y el id del proyecto, nunca el enlace de despliegue ni claves.
- **Pruebas contra la base de desarrollo:** prefijo propio `zz-borrar-`, guarda de host (solo PylarLabs), limpieza al final, y no tocan «Instinto Canino» ni «Prueba Producción».
- **Interfaz sin pruebas automáticas** (ya conocido en el proyecto): se compensa con la lógica en funciones puras probadas y una demo manual en escritorio y 375 px.

## Comprobación con la constitución
- [x] **Principio 1 (simplicidad):** sin dependencias, sin migración, sin tablas, sin reintentos automáticos ni estados nuevos; solo dos archivos de lógica y la pantalla existente.
- [x] **Principio 2 (la spec manda):** cada pieza responde a un RF del mapa. Una desviación señalada: el identificador del proyecto en lugar de su nombre (decisión 1); si no se aprueba, se actualiza la spec antes de implementar.
- [x] **Principio 3 (aislamiento):** autorización en el servidor (`requireAdmin` + rol en `app_metadata`); acotado por id con comprobaciones adicionales; probado con otro cliente y un administrador de control.
- [x] **Principio 4 (secretos y datos personales):** la clave de servidor solo en archivos de servidor; el navegador no recibe el enlace de despliegue ni claves; el email se muestra solo al administrador.
- [x] **Principio 5 (lint y build):** `npm run lint`, `npm run build`, `npm run test` y `npm run test:db` en verde antes de dar algo por hecho.
- [x] **Principio 6 (idioma y contrato):** código en inglés, interfaz y documentación en español; no cambia nada de lo que el panel guarda ni el contrato de `template-landing`.

## Actualizaciones previstas
- **AGENTS.md:** regla de borrado de clientes (orden usuario → archivos → fila; fila al final; no despublica ni borra repo ni proyecto; los admins no se borran) y los dos comandos de prueba nuevos dentro de «Comandos».
- **MEMORY.md:** estado de la spec 006, decisión del identificador del proyecto, y que «Instinto Canino» y «Prueba Producción» se conservan hasta que el usuario pida borrarlos.
- **specs/006-borrar-clientes/tasks.md:** se crea en el paso `/tasks`, después de aprobar este plan.
