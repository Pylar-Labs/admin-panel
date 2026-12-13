---
description: Desglosa el plan en tareas pequeñas y verificables (SDD paso 5)
argument-hint: <carpeta de la spec, p.ej. specs/001-xxx>
---
Lee `$ARGUMENTS/spec.md` y `$ARGUMENTS/plan.md`.
Crea `$ARGUMENTS/tasks.md` con la estructura de `specs/_template/tasks.md`: tareas pequeñas y ordenadas, cada una con sus RF, test primero, marcando las paralelizables con [P]. Toda tarea [P] debe declarar `{archivos: …}` y ninguna [P] de la misma tanda puede compartir archivos con otra; usa `[dep: Tn]` para las dependencias. Cierra con verificación final y actualización de MEMORY.md.
Marca `[haiku]` solo las tareas mecánicas y pequeñas cuyo test las valide de verdad (renombres, CRUD trivial, tests a partir de un criterio ya claro, glue code); ninguna con decisiones de diseño. En caso de duda, sin marca.
No escribas código. Espera mi aprobación.

Cierre: cuando el usuario apruebe `tasks.md`, avisa: «Tareas aprobadas. Haz `/clear` y sigue con `/implement <carpeta>` (mejor por lotes, p.ej. T1-T3).» Si aún hay cambios pendientes, no lo sugieras.
Avisa también, si existe `.claude/agents/orchestrator.md` y hay 4 o más tareas: «Alternativa: orquestador. Haz `/clear`, sal y abre `claude --agent orchestrator`, y dile `ejecuta <carpeta>`. Él reparte entre implementer, tester y reviewer sin poder tocar código; gasta más tokens que `/implement`, úsalo si la spec es grande o quieres revisión independiente en cada lote.»
