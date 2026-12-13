---
description: Verifica el estado actual contra la spec activa y la constitución
argument-hint: [carpeta de la spec]
model: haiku
---
Verifica el trabajo actual ($ARGUMENTS o la spec activa):
1. Ejecuta los tests, el lint y la comprobación de formato indicados en `AGENTS.md`. Si el proyecto no define lint o formato, márcalo "no comprobado" y, si es JS/TS, sugiere `oxlint` + `oxfmt` (ver Convenciones de la plantilla); no lo instales sin preguntar.
2. Comprueba, RF por RF, que cada criterio de aceptación de `spec.md` está cubierto por un test o una prueba manual.
3. Revisa el cumplimiento de cada principio de `docs/constitution.md`.
4. Si hay UI, usa el MCP de Chrome DevTools: abre la app, prueba el flujo, revisa la consola y la vista móvil (375 px).
Informa: qué pasa, qué falla y qué no pudiste comprobar. No arregles nada sin preguntar.
Corre con Haiku (ver README, "Contexto y modelos"): si un criterio es ambiguo o no puedes decidir si pasa, márcalo como "no comprobado" y no lo des por bueno.

Cierre: el informe solo vive en el chat. Avisa: «No hagas `/clear` hasta arreglar lo que falló; después, si hace falta, vuelve a pasar `/verify`.»
