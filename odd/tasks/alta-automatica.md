# ODD alta-automatica
Estado: hecha, en PR sin unir · Rama: feature/alta-automatica (desde `master` `3fbfc24`) · Entrega: ask-on-risk
Siguiente paso: repetir `test:db` (lo corre la persona) y unir el PR.

## Specs
- S1: dar de alta un cliente crea, además del usuario y su sitio, su repositorio en `Pylar-Labs` desde `template-<template>`, su proyecto de Vercel conectado a él y los datos de entrega en `site_deploy` (repositorio, rama, proyecto y enlace de despliegue). Check: el cliente nuevo publica sin correr `set-site-deploy.mjs`.
- S2: crear la web es un paso APARTE del alta: si falla, el cliente y su invitación quedan como están, y la fila ofrece «Crear web» para reintentar. Reintentar continúa donde quedó: nunca crea un segundo repositorio ni un segundo proyecto. Cada paso logrado se guarda en `site_deploy` antes del siguiente. Check: tests con dependencias falsas que fallan en cada paso.
- S3: nombre único y estable para el repositorio y el proyecto: `web-<negocio en minúsculas, sin acentos, con guiones, recortado>-<8 primeros caracteres del site_id>`; sin letras utilizables, `web-<8 caracteres>`. Si ya existe un repositorio con ese nombre, solo se adopta si salió del template correcto; un proyecto, solo si está conectado a ese repositorio. Si no, error claro y no se toca.
- S4: un sitio con repositorio o proyecto ya cargado los conserva; solo se completa lo que falta.
- S5: solo la agencia (`requireAdmin()` primero). El navegador manda el `site_id` y nada más: template, nombre y privacidad salen del servidor. El enlace de despliegue y los tokens nunca llegan al navegador, a los mensajes ni al registro.
- S6: repositorios públicos por ahora; con `SITE_REPOS_PRIVATE=true` en el servidor se crean privados. Se manda siempre el valor explícito.
- S7: si Vercel no permite crear el enlace de despliegue, la web queda creada igual, sin enlace, y se avisa a la agencia. Con enlace, se usa una vez para el primer despliegue si el proyecto no tiene ninguno.
- S8: mensajes para la agencia en español, sin jerga ni detalles internos: falta de permiso de GitHub, falta de permiso de Vercel, template sin marcar como plantilla, repositorio todavía preparándose (reintentar).

## Tasks
- [x] T1 (S1-S8) riesgo:high ruta:delegada {archivos: src/lib/publish/github.ts, src/lib/publish/vercel.ts, src/lib/clients/**, src/app/admin/clientes/**, scripts/tests/**, package.json (lista de tests), .env.example si existe} commit: 261565d
- [x] T2 (S1-S4, S7) riesgo:medium ruta:delegada {archivos: ninguno} commit: —  — alta real de un cliente de prueba y publicación; necesita aprobación.

## Verification
- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run test:db` (lo corre la persona: el modo automático lo bloquea a los agentes)

## Known environmental failures
- El build puede fallar al descargar Google Fonts: reintentar una vez.

## Log
- L1: «cuando esté en línea, seguí con el alta automática de sitios»
- L2 (persona, 2026-12-25): a «¿token ampliado o GitHub App?»: «con el token ampliado, seguí». Se amplía el `GITHUB_TOKEN` actual; si se filtra, da acceso a todos los repositorios de la organización: vive solo en el servidor.
- L3 (pasos de la persona): token con acceso a todos los repositorios y permiso Administration y Contents de escritura; marcar los cuatro `template-*` como plantilla; dar a la app de Vercel en GitHub acceso a todos los repositorios de `Pylar-Labs`.
- L4 (investigación, docs oficiales): `POST /repos/{owner}/{repo}/generate` exige `is_template`, crea PÚBLICO salvo `private: true`, sin historial, un solo commit; `POST /v11/projects` con `gitRepository` y `framework: astro`; Hobby no despliega repos privados de organización ni permite uso comercial (Pro antes de un cliente real). SIN comprobar: si `generate` es asíncrono, si crear el proyecto lanza el primer despliegue, y el endpoint de deploy hooks (no está en la doc de la API; el CLI `vercel deploy-hooks create` existe).
- L6 (T1 escrita, 2026-12-25, sin commit): `createWeb` en `src/lib/clients/web.ts`, `createWebAction(siteId)`, «Crear web» en Clientes. RED solo por módulo inexistente; GREEN 14/14; test 276/276, tsc 0, lint 0 errores, build OK. Endpoint del enlace confirmado en el código del CLI (`POST /v2/projects/{id}/deploy-hooks`), no en la doc. Nada probado contra las API reales. Reviewer y security en curso.
- L7 (persona, 2026-12-25): «ya hice los tres accesos, seguí». Sin comprobar contra las API hasta T2.
- L8 (security, 2026-12-25): HAY QUE CAMBIAR, sin altos ni ruta para un cliente. Media: si falla antes de guardar y el cliente cambia el nombre del negocio, el reintento crearía un segundo repositorio. Bajas: `SITE_REPOS_PRIVATE` mal escrito deja públicos los repositorios; se adopta un repositorio sin mirar si es privado. Aparte, preexistente: avisos críticos en `next` 16.2.9 (en línea), en evaluación. Se corrige junto con lo del reviewer, en una sola tanda.
- L9 (reviewer, 2026-12-25): HAY QUE CAMBIAR. Altos: sin botón para reintentar si solo falta el enlace; un enlace heredado sin proyecto se dispararía. Medios: rama guardada antes de existir y 422 mal leído; proyecto duplicado con datos a mano incompletos; las acciones van en cola. Tanda única en curso. Decisiones: el nombre se RESERVA en `site_deploy` antes de generar; enlace sin proyecto no crea nada y avisa. Aceptado: dos llamadas simultáneas pueden dejar dos enlaces, y otra acción espera a que termine la creación.
- L10 (persona, 2026-12-25): «sí, te autorizo, seguí». T2 AUTORIZADA, solo esto y con el código ya corregido: alta de «ZZ Alta» (Landing, Catálogo) con la variante `+zzalta` de su correo, abrir ESA invitación en su Gmail, crear su repositorio público en `Pylar-Labs` y su proyecto de Vercel, y publicar su web. Commit, push y borrado: por pedir.
- L11 (persona, 2026-12-25): «si te autorizo»: Next.js y `eslint-config-next` a 16.5.3 en su propio PR (`fix/actualizar-next`) y unirlo a `master` si pasan tests, build y un repaso en navegador. Hasta entonces, el servidor local solo con `-H 127.0.0.1`.
- L12 (2026-12-25): tanda de corrección hecha, sin commit: RED 12 de 24, GREEN 24/24; test 286/286, tsc 0, lint 0 errores, build OK. `borrar.test.mjs` cambió: falta `test:db`. Recheck del reviewer en curso.
- L13 (recheck, 2026-12-25): LISTO; 15/15 mutaciones detectadas. Avisos menores: un nombre reservado sin repositorio creado confunde al publicar y al borrar; el script no permite quitar el enlace que el mensaje sugiere quitar; con proyecto ya cargado no se mira la privacidad; «Crear web» reaparece hasta recargar la lista. Se ajustan con lo que salga de T2. T2 en curso, servidor solo en 127.0.0.1.
- L14 (T2, 2026-12-25): alta real de «ZZ Alta» con un solo clic: cliente en 2 s, web en 23 s, sin avisos. Sitio `354473cf-35ba-4fd8-b6d0-36b14e3045b6`, repositorio `Pylar-Labs/web-zz-alta-354473cf`, proyecto `prj_HzQ9MwcvD32GFdIqvCsiUJSx4edO`; al navegador solo llega `hasHook`. Faltan: comprobar lo creado en GitHub y Vercel, y publicar.
- L15 (2026-12-25): comprobado en GitHub y Vercel: repositorio público desde `template-landing`, rama `master`, un commit sin correo personal; proyecto conectado; crear el proyecto NO despliega solo, lo hizo el enlace (`READY` en 21 s); https://web-zz-alta-354473cf.vercel.app responde sin login y muestra los datos de demostración. `test:db` corrido por la persona: termina en 0. Next 16.5.3 en `fix/actualizar-next` (`4a34f55`), 262/262, vista previa en verde; `guard.mjs` bloqueó `gh pr create`: lo abre la persona; no se une sin repaso en navegador.
- L16 (T2, 2026-12-25): «ZZ Alta» publicó sin correr ningún script (~27 s) y republicó sin cambios (~31 s); web vista a 375. Persona: «sí, te autorizo, seguí»: con todo en verde, borrar «ZZ Alta» del panel y commit LOCAL en `feature/alta-automatica`. Ajustes menores del recheck y Next 16.5.3 en este árbol, en curso.
- L17 (2026-12-25): Vercel confirma la construcción nueva al republicar sin cambios (mismo commit). Ajustes A-D hechos (RED 5, GREEN 96/96 en esos archivos) y Next 16.5.3 en este árbol: test 288/288, tsc 0, lint 0 errores, build OK. Repaso en navegador y borrado de «ZZ Alta» en curso.
- L18 (2026-12-25): panel con Next 16.5.3 recorrido en el navegador (Clientes a 1280 y 375, claro y oscuro; todas las secciones del cliente; guardar persiste; consola limpia). «ZZ Alta» borrado; quedan a mano su repositorio y su proyecto. Sin probar en real: reintentar tras un fallo, web sin enlace (S2 y S7, solo con tests), los otros tres templates y el alta desde el panel en línea. Los ajustes A-D no pasaron por el reviewer, y `test:db` se corrió antes de ellos. `next dev` agrega un bloque suyo a `AGENTS.md`: se deja, lo vuelve a crear.
- L19 (2026-12-25): Next 16.5.3 unido por la persona (PR #21, `df2d412`) y en línea: `/login` 200, `/admin*` redirige. Persona: «cuando esté en línea, subí el alta automática»: push de la rama y PR; unirlo, por pedir.
- L5 (decisión del agente): paso aparte del alta y no dentro de su «deshacer»: borrar repositorios automáticamente ante un fallo es más peligroso que reintentar. Borrar un cliente sigue sin borrar su repositorio ni su proyecto. Hasta la primera publicación, la web nueva muestra los datos de demostración del template.
