# ODD mejora-diseno-panel
Estado: en curso · Rama: feature/mejora-diseno-panel (desde `master` `1b31f76`) · Entrega: ask-on-risk
Siguiente paso: T2. Un commit local por tarea; nada se sube sin pedirlo.

Contexto: lleva el panel a la dirección A de `docs/design.md` (tokens en `docs/design/tokens.css`, maquetas en `docs/design/`). Los hallazgos salen de leer el código el 2026-12-22; los marcados «inferido» se confirman en navegador antes de corregir.
Fuera de alcance: la posible pérdida de datos por lectura fallida o lenta (se arregla aparte y ANTES; T5 y T7 dependen de eso), los textos «producto» en portfolio (T5 de `panel-multi-template`), el inicio de la dirección C, dependencias nuevas y cambios del contrato.

## Specs
- S1: todos los colores salen de tokens, y claro y oscuro usan los valores de `docs/design/tokens.css`. Check: buscar `(zinc|red|amber|emerald)-[0-9]|bg-white` en `src/app` y `src/components` con extensión `.tsx` no da resultados, salvo `bg-white/15` del logo de `/login`.
- S2: en oscuro y en claro el texto tiene 4,5:1 y el borde de campos e interruptores 3:1. Hoy: títulos en oscuro ~1,1:1, `zinc-400` ~2,5:1, borde de campo ~1,3:1. Check: navegador, medir título, ayuda, estado vacío, error, botón eliminar y borde de campo en cada sección, en los dos temas.
- S3: eliminar una foto de la galería y editar o eliminar un servicio, testimonio o producto se puede con el dedo y con teclado; los botones se ven siempre, miden 44×44 y su nombre incluye el elemento. Ejemplo: «Eliminar Docena de medialunas». Check: navegador a 375 px táctil y recorrido con Tab; el árbol de accesibilidad no tiene botones sin nombre.
- S4: se puede elegir una imagen solo con teclado (Tab y Enter o Espacio), con foco visible; arrastrar sigue funcionando. Check: navegador, sin ratón, en Imágenes y en el diálogo de producto.
- S5: ningún diálogo queda cortado: a 375×667, con el formulario de producto completo, «Guardar cambios» se ve y el cuerpo tiene scroll (hoy, corte inferido). El botón de cerrar se llama «Cerrar». Check: navegador a 375×667 y 1280×800.
- S6: el menú móvil contiene el foco, cierra con Escape, devuelve el foco al botón que lo abrió, tiene scroll propio e incluye «Salir»; la sección activa lleva `aria-current="page"`. Check: navegador a 375 px con teclado.
- S7: ninguna pantalla desborda ni recorta en horizontal a 375 px; en Clientes, una fila con «Invitación pendiente» muestra «Editar» y «Eliminar» completos (hoy, recorte inferido). El marco usa `100dvh`. Check: navegador, `scrollWidth` igual al ancho y captura de Clientes.
- S8: todos los campos tienen nombre accesible, incluidos botones del inicio, cifras, destacados, horarios, títulos de sección y email de la cuenta. Check: `document.querySelectorAll('input,select,textarea')` sin ninguno que carezca de `labels` y `aria-label`.
- S9: botones, campos y selectores miden 44 px de alto; los campos usan 16 px de letra por debajo de 1024 px, incluidos horarios y mapa. Check: navegador a 375 px, medir en Mi negocio, Catálogo y Clientes.
- S10: mientras cargan los datos se ve una silueta, nunca «vacío» ni pantalla en blanco; si la carga falla aparece un error con «Reintentar» y no se muestra un formulario editable. Check: navegador con red lenta y con la petición bloqueada, en las seis secciones de datos.
- S11: el panel sabe si lo guardado difiere de lo publicado. Ejemplos: cambio un precio y guardo → «Cambios sin publicar»; publico y termina → «Al día»; vuelvo el precio al valor publicado y guardo → «Al día»; cambio solo un horario, que no se publica → sigue «Al día»; web nunca publicada → «Cambios sin publicar»; última entrega fallida → no dice «Al día». La respuesta no incluye datos publicados, repositorio ni enlaces. Check: `npm run test`, un caso por ejemplo, y el test de guardas de acciones en verde.
- S12: la barra de guardado muestra los tres estados de `docs/design.md` con sus textos exactos: «Tenés cambios sin guardar», «Guardado, pero todavía no se ve en tu web», «Tu web está al día». «Descartar» vuelve a lo último guardado; si guardar falla, no se pierde lo escrito. Check: navegador en Mi negocio, Imágenes, Catálogo y Redes, a 375 y 1280 px.
- S13: la cabecera muestra «Cambios sin publicar», «Publicando», «Al día» o «No se publicó», y Publicar deja de decir que la web está publicada cuando hay cambios guardados sin publicar. Si el estado no se puede consultar, no se afirma ninguno. Check: navegador, guardar → ver aviso → publicar → «Al día».
- S14: los datos que faltan se listan con un enlace que lleva al campo y lo enfoca; Mi negocio tiene el índice «En esta página» desde 1240 px. Check: navegador, tocar «Completar» deja el foco en el campo correcto.
- S15: el icono de un servicio se elige viendo el dibujo y un nombre en español; el valor guardado sigue siendo el del contrato. Un valor viejo fuera de la lista se conserva hasta que el cliente elija otro. Check: navegador, elegir «Camión», guardar y comprobar `Truck` en la base de pruebas.
- S16: sin jerga ni inglés en la interfaz: «Imagen principal», «Tipo de web», voseo en el aviso de borrado de cliente; el error de login usa `role="alert"`; los títulos de tarjeta son encabezados; con movimiento reducido no hay escala ni pulsos. Check: navegador con `prefers-reduced-motion: reduce` y árbol de accesibilidad.
- S17: guardar, publicar, límites y permisos se comportan igual que hoy. Check: `npm run test` en verde sin cambiar expectativas existentes.

## Tasks
Orden por valor; T1 va primero porque el resto se apoya en sus tokens.
- [x] T1 (S1, S2) riesgo:medium ruta:inline {archivos: src/app/globals.css, src/app/admin/layout.tsx, src/app/admin/{negocio,imagenes,servicios,catalogo,testimonios,redes,cuenta,publicar,clientes}/page.tsx, src/components/admin/{ImageUpload,LimitedField,NotPublishedNotice}.tsx, src/components/ui/{button,badge,switch}.tsx} commit: a0de693 · Ojo: `--input` pasa a ser más oscuro y también tiñe campos deshabilitados e interruptor; revisar esos usos.
- [x] T2 (S3, S4) riesgo:medium ruta:inline {archivos: src/components/admin/ImageUpload.tsx, src/app/admin/{imagenes,servicios,testimonios,catalogo}/page.tsx} commit: 906d7a7
- [x] T3 (S5, S6, S7) riesgo:medium ruta:inline {archivos: src/components/ui/dialog.tsx, src/components/admin/{Sidebar,Header}.tsx, src/app/admin/layout.tsx, src/app/admin/{clientes,catalogo,servicios,testimonios}/page.tsx} commit: da28773
- [x] T4 (S8, S9) riesgo:medium ruta:inline {archivos: src/components/ui/{button,input,textarea}.tsx, src/components/admin/{NativeSelect,LimitedField}.tsx, src/app/admin/{negocio,cuenta}/page.tsx} commit: dcaf066
- [ ] T5 (S10) riesgo:medium ruta:inline {archivos: src/app/admin/{negocio,imagenes,servicios,catalogo,testimonios,redes}/page.tsx, componente nuevo de estado de carga en src/components/admin} commit: — · Depende del arreglo previo de la lectura fallida, que define cómo se informa el error.
- [ ] T6 (S11, S17) riesgo:high ruta:delegada {archivos: src/lib/publish/publish.ts, src/lib/publish/server-deps.ts, src/app/admin/publicar/actions.ts, scripts/tests/publish-flow.test.mjs} commit: — · Riesgo alto: acción de servidor que lee `site_deploy`; reviewer independiente.
- [ ] T7 (S12, S13, S14, S17) riesgo:medium ruta:inline {archivos: barra e insignia nuevas en src/components/admin, src/components/admin/{Header,Sidebar,SaveButton,SectionIssues}.tsx, src/app/admin/layout.tsx, src/app/admin/{negocio,imagenes,catalogo,redes,publicar}/page.tsx} commit: — · Depende de T6 y del arreglo de lectura.
- [ ] T8 (S15, S16) riesgo:medium ruta:inline {archivos: src/app/admin/{servicios,imagenes,clientes}/page.tsx, src/app/login/page.tsx, src/components/ui/card.tsx, src/app/globals.css} commit: —

### Sobre «cambios sin publicar» (T6)
- Lo que ya hay: `site_deploy.published_data` guarda el último contenido enviado a publicar, y `buildSiteData` arma el actual. Comparar ambos parece alcanzar **sin guardar nada nuevo en la base**. La comparación tiene que ignorar el orden de las claves, como ya hace `github.ts`. Es una lectura del código, sin probar.
- Límite conocido: `published_data` se guarda antes de la entrega, así que por sí solo no prueba que la web lo muestre; hay que combinarlo con `status`.
- Si al implementar hiciera falta una columna o tabla nueva, se para y se pide aprobación a la persona: es un cambio de esquema.

### Decisiones pendientes de la persona
- D1 RESUELTA (2026-12-25): «solo «sin guardar» y «guardado», seguí». Cuando la agencia edita a un cliente, la barra y la cabecera no muestran ni consultan el estado de publicación; no hay acción de servidor nueva para administradores.
- D2 (solo si T6 lo necesita): aprobar un cambio de esquema.

## Verification
- `npm run lint`
- `npm run build` (si falla al bajar Google Fonts, reintentar)
- `npm run test`
- `node scripts/design-check.mjs`
- Navegador: `npm run dev` con un usuario de prueba, cada sección a 375×812 táctil y 1280×800, claro y oscuro, consola sin errores.

## Known environmental failures
- (ninguno conocido)

## Log
- L1: "la evolutiva, segui con esa"
- L2 (2026-12-22): auditoría solo desde el código (sin servidor ni sesión). Maquetas a, b y c revisadas en Chrome; la persona eligió A sin el inicio de C. B y C, descartadas con su motivo en `docs/design.md`.
- L4 (persona, 2026-12-25): «cuando esté en verde, unilo y seguí», «cuando esté en línea, seguí con el repaso de los colores», «cuando termine el repaso, hacé el commit y seguí», «cuando termine la segunda tarea, hacé el commit y seguí»: commits LOCALES por tarea.
- L5 (T1, 2026-12-25): 91 líneas con color fijo pasan a tokens; incluye además `pagina`, `NativeSelect`, `input`, `textarea`, `login` y `aceptar-invitacion`. Test 288/288, tsc 0, lint 0 errores, build y design-check OK. Navegador, claro y oscuro, 1280 y 375: texto ≥5,69:1 y borde de campo ≥3,40:1. Defecto hallado y corregido: interruptor apagado sin fondo por dos clases pegadas; se vuelve a mirar en el repaso de T2. Sin ver: Servicios y Testimonios (el único cliente es portfolio) y Publicar con sitio propio.
- L6 (persona, 2026-12-25): «sí, te autorizo, seguí»: crear el cliente de prueba «ZZ Diseño» (Landing, Catálogo) con una variante de su correo, abrir solo esa invitación, dejar que se creen su repositorio público y su proyecto de Vercel, y borrarlo del panel al terminar el diseño. T2 escrita, sin commit: test 288/288, tsc 0, build OK; falta el navegador.
- L7 (T2, 2026-12-25): vista con «ZZ Diseño» (sitio `f7454cba-3729-4f57-a2d6-f965208e4e89`, repositorio `Pylar-Labs/web-zz-diseno-f7454cba`, proyecto `prj_Cpz0KPU3HP9vQtygvifnzhsRC2wJ`) a 375 táctil y 1280: botones de 44×44 siempre visibles y con nombre; elegir foto con Enter y Espacio, foco visible, arrastrar activo. T1 completa: interruptor apagado 3,65:1 y 4,15:1; Servicios, Testimonios y Publicar ≥5,69:1. Sin test automático: el repo no prueba interfaz. Hallazgos para otras tareas: tema y salir miden 36×28 (T4); el interruptor de lista no nombra el elemento (T4); «vacío» falso al cargar Servicios y Testimonios (T5). Aparte, sin reproducir: justo tras aceptar la invitación apareció una vez «Tu cuenta no tiene un sitio asignado», y al recargar se fue.
- L8 (T3, 2026-12-25): vista a 375×667, 375×500 y 1280×800: producto completo con «Guardar cambios» a la vista (92 % y 85 %); foco contenido, Escape y retorno del foco en diálogos y menú; `scrollWidth` 375 en las nueve pantallas; fila «Invitación pendiente» simulada, completa. Defecto: al desplazar, el texto tocaba el título; corregido con separación y línea bajo la cabecera, se mira en el repaso de T4. Sin medir: diálogos y menú en oscuro.
- L9 (persona, 2026-12-25): commit local al terminar T4, T5, T6 y T7, y seguir; «cuando termine la octava tarea, hacé el commit y borrá «ZZ Diseño»». Push y PR de esta rama: por pedir. Si T6 necesita cambiar la base, se para y se pregunta.
- L10 (T4, 2026-12-25): vista a 375, 1023 y 1280: controles de 44 px, campos de 16 px por debajo de 1024, sin desborde, «Guardar cambios» del producto a la vista a 375×667 y cabecera del diálogo separada (T3 corregida); diálogos en oscuro ≥7,29:1. Los pares «Título»/«Subtítulo» repetidos están en grupos con nombre: S8 cumple. Ajustados tras el repaso: «Mostrar precios» y enlaces del menú, de 40 a 44. Sin ver: `pagina` (solo restaurante) y tacto real.
- L11 (T5, 2026-12-25): seis secciones con carga retardada y con fallo (rechazo y 500): silueta, nunca «vacío»; error con «Reintentar», sin formulario. Altas, ediciones y borrados siguen igual. Ajustado tras el repaso: el foco se perdía al reintentar y al borrar; al guardar, va con la barra de T7, igual que el título de cabecera, que decía «Mi negocio» durante cualquier carga.
- L12 (T6, 2026-12-25): `getStatus()` suma `publication`: `pending`, `publishing`, `up_to_date`, `failed` o `unknown`, sin esquema ni acción nueva. Reviewer: HAY QUE CAMBIAR (un fallo tras guardar la versión, y una confirmación que pisaba otra publicación, daban un «al día» falso); corregido; recheck LISTO, test 298/298. Aceptado: `saveVersion` que graba pero responde error, publicación lenta con el bloqueo vencido, y 2-4 lecturas más por sondeo. Sin probar contra la base real hasta T7.
- L3 (2026-12-22): nada implementado. Quedan por confirmar en navegador los hallazgos inferidos de S5 y S7, el zoom de iOS y la barra del navegador sobre el marco.
