# ODD limites-por-plan
Estado: planificada · Rama: feature/panel-multi-template · Entrega: ask-on-risk
Siguiente paso: T1.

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
- [ ] T1 (S1, S2, S3, S6, S7) riesgo:high ruta:delegada {archivos: src/lib/clients/plan.ts o equivalente, src/lib/publish/**, sus tests} commit: —  — topes, bloqueo en el servidor y mensaje. High: decide qué sale a la web.
- [ ] T2 (S5, S7) riesgo:high ruta:delegada {archivos: src/lib/clients/**, src/app/admin/clientes/**, sus tests} commit: —  — plan en el alta y cambio de plan. High: autorización.
- [ ] T3 (S3, S4) riesgo:medium ruta:delegada {archivos: src/lib/sections.ts, src/components/admin/Sidebar.tsx, src/app/admin/{catalogo,publicar}/**, sus tests} commit: —  — lo que ve el cliente.
- [ ] T4 (S1-S6) riesgo:medium ruta:delegada {archivos: ninguno} commit: —  — recorrido en navegador; crear un cliente de prueba necesita aprobación.

## Verification
- `npx tsc --noEmit` · `npm run lint` · `npm run test` · `npm run build`
- `npm run test:db` (lo corre la persona: `! npm run test:db`)

## Known environmental failures
- `npm run build` puede fallar al descargar Google Fonts: reintentar una vez.
- `guard.mjs` bloquea comandos que mencionan `.env`: parar y reportar, no rodear.

## Log
- L1 (petición literal, 2026-12-22): «seguí con los límites por plan». Después: «bloqueá la publicación cuando supere el límite».
- L2 (decisiones del agente, informadas a la persona salvo la última): cuentan solo los activos; platos y proyectos cuentan como productos; clientes existentes sin plan y sin tope; restaurante sin Esencial (su contrato no lo admite); testimonios sin límite, porque Notion se contradice (solo Negocio+ en «Planes y precios», cualquier plan en «Templates»). Portfolio sin Esencial: Notion le da «galería simple» sin decir cuántos proyectos, y con tope 0 no tendría sentido; falta contárselo.
- L3 (fuera de alcance, sin definir en ninguna fuente): add-on de +10 productos, páginas por plan (los templates tienen las que tienen), fotos, servicios, Cal.com como add-on, panel como add-on de Esencial.
