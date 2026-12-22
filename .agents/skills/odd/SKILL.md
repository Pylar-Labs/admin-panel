---
name: odd
description: "Ejecuta el protocolo ODD sobre un encargo (autorizar, explorar, clasificar, implementar, cerrar)"
---
<!-- Generado por scripts/sync-codex.mjs desde .claude/: edita la fuente y vuelve a ejecutarlo. -->
Uso: `$odd <resultado que quieres obtener>`

Encargo: lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)
Sigue el protocolo ODD de `AGENTS.md`, en este orden:
1. **Autorizar**: ¿el encargo pide cambiar algo? Si es una pregunta, explicación o investigación, responde en solo lectura y para.
2. **Explorar** el código y los requisitos (`@MEMORY.md`, `docs/constitution.md`, `docs/roadmap.md`) en proporción al encargo. El roadmap orienta, no autoriza; si el encargo no encaja en él, dilo en una línea y sigue.
3. **Resolver incertidumbre**: investiga solo lo que sea dudoso y pregunta solo decisiones que son de la persona (una a una).
4. **Clasificar**: pequeña = se entiende, riesgo contenido y se reanuda con la petición + `git diff`. Grande = falla ese test. El número de archivos no decide.
5. **Documento antes de la primera escritura** (solo si es grande): copia `odd/tasks/_template.md` a `odd/tasks/<feature>.md`, dile en una línea cuántas tareas tiene y espera mi OK si hay decisiones abiertas.
6. **Implementar tarea a tarea**: test primero (RED → GREEN → REFACTOR) cuando haya test determinista posible; marca `[x]` solo con prueba; commit por unidad (~400 líneas, una unidad de riesgo alto sola). Sin push ni PR.
7. **Cerrar**: informa resultado verificado, checks fallidos o pendientes y siguiente paso; actualiza `MEMORY.md` y la línea `R#` de `docs/roadmap.md` que corresponda.
