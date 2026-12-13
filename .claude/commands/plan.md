---
description: Genera plan.md técnico a partir de una spec aprobada (SDD paso 4)
argument-hint: <carpeta de la spec, p.ej. specs/001-xxx>
---
Lee `docs/constitution.md`, `AGENTS.md`, `@MEMORY.md` y `$ARGUMENTS/spec.md`.
Si quedan [NECESITA ACLARACIÓN] sin resolver, párate y pregúntame.

Crea `$ARGUMENTS/plan.md` con la estructura de `specs/_template/plan.md`:
enfoque técnico, archivos a tocar, modelo de datos, mapa RF → implementación → test, riesgos y comprobación contra cada principio de la constitución.
No escribas código de producción. Espera mi aprobación.

Cierre: cuando el usuario apruebe `plan.md`, avisa: «Plan aprobado. Haz `/clear` y sigue con `/tasks <carpeta>`.» Si aún hay cambios pendientes, no lo sugieras.
