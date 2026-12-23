# ODD limites-por-plan
Estado: T1-T3 escritas, falta T4 · Rama: feature/panel-multi-template · Entrega: ask-on-risk
Siguiente paso: T4 (recorrido en curso con «ZZ Prueba Planes»; borrarlo al final).

Contexto: R8 del roadmap. `site_config.plan` (`esencial` | `catalogo` | `negocio` | nulo) ya existe y un cliente no puede cambiarlo (`site_config_plan_guard`, migración `20261222020000`, aplicada). Hoy solo lo usa restaurante. No hace falta migración.

## Specs
- S1 (persona, literal): «bloqueá la publicación cuando supere el límite». El bloqueo ocurre en el SERVIDOR, al publicar, con el plan y los productos leídos ahí; no basta con deshabilitar un botón. Un sitio bloqueado puede seguir cargando y guardando, y su web publicada no cambia (sin commit ni despliegue).
- S2: topes de productos ACTIVOS por plan (Notion «Planes y precios»): Esencial 0 («No incluye: catálogo de productos»), Catálogo 20, Negocio+ 50. Platos y proyectos cuentan como productos; los inactivos no. Plan nulo = sin tope de plan (solo el del contrato). Los topes viven en UN solo lugar. Check: con 20 activos en Catálogo publica; con 21 no; 21 con uno inactivo sí; 50/51 en Negocio+; 1 en Esencial no; plan nulo con 60 sí.
- S3: el mensaje de bloqueo dice el plan, el tope, cuántos hay y qué hacer, con la palabra del template (productos, platos, proyectos) y sin rutas técnicas. Ejemplo: «Tu plan Catálogo permite hasta 20 productos activos y tenés 23. Desactivá 3 o pedile a la agencia pasar de plan.» Sale en Publicar, enlazado al catálogo, junto a los demás problemas, y en la pantalla del catálogo, que además muestra cuántos usa («12 de 20»). Guardar nunca se bloquea.
- S4: con Esencial el cliente no ve la sección del catálogo (por URL, el aviso de sección no usada). Si quedaron productos activos de un plan anterior, no puede quedar atrapado: mientras tenga alguno activo, la sección sigue visible para desactivarlos.
- S5: la agencia elige el plan al dar de alta en los cuatro templates y puede cambiarlo después desde `/admin/clientes`, con confirmación que nombra el cliente, el plan actual y el nuevo. Landing y profesional: los tres. Restaurante y portfolio: Catálogo y Negocio+. En el alta, Catálogo por defecto. Los clientes existentes quedan sin plan («Sin plan») hasta que se les asigne uno. La acción empieza por `requireAdmin()`, usa service role, valida en el servidor el plan contra el template guardado del sitio y no cambia ningún otro dato.
- S6: bajar de plan no borra nada. Restaurante de Negocio+ a Catálogo conserva `extra_page` guardada pero no la publica. Reintentar una entrega nunca saca a la web algo que el plan actual no permite: si `published_data` no cumple el plan actual, no se reenvía y se pide publicar de nuevo.
- S7: sin plan asignado, todo sigue igual que hoy en los cuatro templates. Check: `npm run test` y `npm run test:db` sin debilitar expectativas existentes.

## Tasks
- [x] T1 (S1, S2, S3, S6, S7) riesgo:high ruta:delegada {archivos: src/lib/clients/plan.ts o equivalente, src/lib/publish/**, sus tests} commit: ae80f4c  — topes, bloqueo en el servidor y mensaje. High: decide qué sale a la web.
- [x] T2 (S5, S7) riesgo:high ruta:delegada {archivos: src/lib/clients/**, src/app/admin/clientes/**, sus tests} commit: ae80f4c  — plan en el alta y cambio de plan. High: autorización.
- [x] T3 (S3, S4) riesgo:medium ruta:delegada {archivos: src/lib/sections.ts, src/components/admin/Sidebar.tsx, src/app/admin/{catalogo,publicar}/**, sus tests} commit: d6d945e  — lo que ve el cliente.
- [ ] T4 (S1-S6) riesgo:medium ruta:delegada {archivos: ninguno} commit: —  — recorrido en navegador; crear un cliente de prueba necesita aprobación.

## Verification
- `npx tsc --noEmit` · `npm run lint` · `npm run test` · `npm run build`
- `npm run test:db` (lo corre la persona: `! npm run test:db`)

## Known environmental failures
- `npm run build` puede fallar al descargar Google Fonts: reintentar una vez.
- `guard.mjs` bloquea comandos que mencionan `.env`: parar y reportar, no rodear.

## Log
- L1 (petición literal, 2026-12-22): «seguí con los límites por plan». Después: «bloqueá la publicación cuando supere el límite».
- L2 (decisiones del agente, todas informadas a la persona, que respondió «dale, seguí con T1»): cuentan solo los activos; platos y proyectos cuentan como productos; clientes existentes sin plan y sin tope; restaurante sin Esencial (su contrato no lo admite); testimonios sin límite, porque Notion se contradice (solo Negocio+ en «Planes y precios», cualquier plan en «Templates»). Portfolio sin Esencial: Notion le da «galería simple» sin decir cuántos proyectos, y con tope 0 no tendría sentido.
- L4 (T1 escrita, 2026-12-22, sin commit): topes y mensaje en `src/lib/clients/template.ts` (`PLAN_LIMIT`, `itemWords`, `planLimitMessage`), bloqueo, aviso y reintento en `publish.ts`. Implementer: test 245/245, tsc 0, lint 0 errores, build OK. Negocio+ no ofrece «pasar de plan» (no hay uno superior). Reviewer en curso.
- L5 (T1 revisada, 2026-12-22): reviewer LISTO, sin altas ni medias; tsc 0, test 245/245, 14 de 16 mutaciones detectadas. Se cuenta exactamente lo que se publica y bloqueado no guarda, escribe ni despliega. Baja corregida junto con T2: `published_data` con forma rara dejaba el bloqueo tomado 10 min. Para T3: en el catálogo, desactivar o borrar no refresca el aviso (`page.tsx:156-184`), así que «Desactivá 3» seguiría hasta recargar. T2 en curso.
- L6 (T2 escrita, 2026-12-22, sin commit): `changePlan` en `src/lib/clients/plan.ts`, `plansFor` por template, `changePlanAction`, plan en el alta, «Sin plan» en la lista y diálogo de cambio. Implementer: test 251/251, tsc 0, lint 0 errores, build OK. Dos expectativas cambiadas por S5 (fuera de restaurante el plan elegido ahora se guarda). Falta `test:db`. Security en curso; T3 en curso a la vez, en archivos distintos.
- L7 (T2 revisada y T3 escrita, 2026-12-22, sin commit): security LISTO, sin hallazgos; por lectura, la base se confirma con `test:db`. Aceptado: una publicación en vuelo mientras se baja el plan puede salir con el anterior. T3: contador (`plan-usage.ts`), aviso que se refresca con cada cambio de la lista, Esencial oculta el catálogo salvo con activos (`useCatalogShown.ts`). Implementer: test 253/253, tsc 0, lint 0 errores, build OK. Pendiente: `test:db` (persona), commits y T4 (ambos necesitan aprobación). Plan de T4: cliente profesional de prueba (admite Esencial) conectado a `zz-profesional-prueba`, que ya está en el token.
- L8 (2026-12-22/23): `test:db` 163/163 corrido por la persona, incluidos «el cambio de plan escribe solo `plan`» y «el cliente no puede cambiar su plan». La persona autorizó los commits, el alta de «ZZ Prueba Planes» (Profesional, Catálogo, `site_id` `af72cef2-a99c-4551-8141-c23d3ff6977a`), publicar en `zz-profesional-prueba` y borrar el cliente al final. Alta hecha con un solo envío; planes por template correctos en el formulario; sitio conectado por la persona. T4 en curso.
- L3 (fuera de alcance, sin definir en ninguna fuente): add-on de +10 productos, páginas por plan (los templates tienen las que tienen), fotos, servicios, Cal.com como add-on, panel como add-on de Esencial.
