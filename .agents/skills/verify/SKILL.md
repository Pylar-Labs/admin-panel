---
name: verify
description: "Verifica el estado actual contra la feature activa y la constitución"
---
<!-- Generado por scripts/sync-codex.mjs desde .claude/: edita la fuente y vuelve a ejecutarlo. -->
Uso: `$verify [odd/tasks/<feature>.md]`

Verifica el trabajo actual (lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada) o la feature activa):
1. Ejecuta los tests, el lint y la comprobación de formato indicados en `AGENTS.md`. Si el proyecto no define lint o formato, márcalo "no comprobado" y, si es JS/TS, sugiere `oxlint` + `oxfmt` (ver Convenciones de la plantilla); no lo instales sin preguntar.
   Seguridad: ejecuta `gitleaks git --redact --no-banner` (historial completo) y el escaneo de dependencias del stack (`npm audit`, `pip-audit`, `osv-scanner`…). Si `gitleaks` no está instalado o el stack no tiene escáner de dependencias, márcalo "no comprobado"; no instales nada sin preguntar.
2. Comprueba, `S#` por `S#`, que cada ejemplo y check del documento de feature está cubierto por un test o una prueba manual.
3. Revisa el cumplimiento de cada principio de `docs/constitution.md`.
4. Si hay UI, usa el MCP de Chrome DevTools: abre la app, prueba el flujo, revisa la consola y la vista móvil (375 px).
   Si hay interfaz (salvo `Interfaz: no` en `AGENTS.md`), ejecuta `node scripts/design-check.mjs` y compara cada pantalla tocada con su maqueta de `docs/design/mockups/` (capturas a 1440 y 375 px); las diferencias se informan. Si existe `docs/design.md`, comprueba además lo objetivo: fuentes y colores usados = los del documento, contraste de texto ≥ 4.5:1, sin desborde horizontal a 375 px, foco visible, respeto a `prefers-reduced-motion`. En Android: colores, tamaños y fuentes escritos a mano fuera del tema, áreas táctiles ≥ 48 dp, tema claro/oscuro y, en TV, que todo elemento interactivo tenga estado de foco y sea alcanzable con el D-pad; las capturas vienen de emulador/dispositivo, y si no hay, "no comprobado". El juicio estético ("se ve moderno") no lo decides tú: márcalo "no comprobado" y adjunta las capturas para que lo vea el usuario.
Informa: qué pasa, qué falla y qué no pudiste comprobar. No arregles nada sin preguntar.
Corre con Haiku (ver README, "Contexto y modelos"): si un criterio es ambiguo o no puedes decidir si pasa, márcalo como "no comprobado" y no lo des por bueno.

Cierre: el informe solo vive en el chat. Avisa: «No hagas `/clear` hasta arreglar lo que falló; después, si hace falta, vuelve a pasar `/verify`.»
