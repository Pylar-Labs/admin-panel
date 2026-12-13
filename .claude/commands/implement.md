---
description: Implementa las tareas de una spec, una a una, con tests como puerta (SDD paso 6)
argument-hint: <carpeta de la spec> [tarea, p.ej. T1-T3]
---
Implementa $ARGUMENTS.
Lee `docs/constitution.md`, `AGENTS.md`, `@MEMORY.md`, y `spec.md`, `plan.md`, `tasks.md` de la spec.

Reglas:
- Marca `[x]` en `tasks.md` al completar cada tarea.
- Test primero; no avances con tests en rojo.

Ejecución en paralelo (tareas `[P]`):
- Agrupa en una tanda las tareas `[P]` cuyas dependencias (`[dep:]`) ya estén hechas y cuyos `{archivos:}` no se solapen entre sí. Si una `[P]` no declara archivos, trátala como secuencial.
- Lanza toda la tanda en UN solo mensaje con varias llamadas al tool `Agent`, cada una con `isolation: "worktree"`. Una llamada por mensaje sería secuencial.
- Tipo de agente: si existe `.claude/agents/implementer.md`, usa `subagent_type: "implementer"` para código y `"tester"` (solo escribe en tests/, lo impone un hook) para tareas de solo tests; si no, `general-purpose`.
- Prompt de cada agente (autocontenido, no heredan tu contexto): la tarea textual, su RF, rutas de `spec.md`/`plan.md`/`docs/constitution.md`, los únicos archivos que puede tocar, "test primero, no avances en rojo, no implementes nada fuera de la spec" y qué devolver (archivos cambiados, resultado de tests, decisiones tomadas).
- Al volver: lee cada resumen, integra los worktrees uno a uno, resuelve conflictos, corre la suite completa y solo entonces marca `[x]`. Si algo falla, no avances a la siguiente tanda.
- Las tareas sin `[P]` o con dependencias pendientes se hacen una a una, en orden, tú mismo.

Modelo por tarea (opcional, marca `[haiku]` en `tasks.md`):
- Solo las tareas marcadas `[haiku]` (mecánicas, pequeñas, con test que las valide) pueden ir a un agente con `model: "haiku"`. Una tarea `[P]` marcada se lanza así; una secuencial marcada también se puede delegar a un agente con `model: "haiku"`. Las demás, con el modelo de la sesión.
- Escalado: si una tarea `[haiku]` deja los tests en rojo tras 2 intentos, descarta su resultado y rehazla con el modelo de la sesión. No mantengas un parche a medias de Haiku.
- Haiku nunca decide diseño: si falta una decisión, el agente devuelve la duda y tú me la preguntas.
- Por lotes: para liberar contexto, `/clear` entre lotes (`T1-T3`, luego `T4-T6`); el estado queda en `tasks.md` y `MEMORY.md`. Actualiza `MEMORY.md` antes de limpiar.
- Si el usuario pide `secuencial`, ignora este bloque.
- No implementes nada que no esté en la spec. Si falta una decisión, para y pregunta.
- Al terminar: ejecuta la verificación de AGENTS.md, actualiza `MEMORY.md` y resume qué hiciste, cómo lo verificaste y decisiones que debo revisar.

Cierre de cada lote: tras marcar las `[x]` y actualizar `MEMORY.md`, avisa: «Lote terminado y estado guardado. Haz `/clear` y sigue con `/implement <carpeta> Tn-Tm`.» Al acabar todas las tareas, el siguiente paso es `/clear` y `/review-parallel`.
