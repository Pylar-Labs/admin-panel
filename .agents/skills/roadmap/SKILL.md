---
name: roadmap
description: "Crea o revisa docs/roadmap.md, la línea a seguir del proyecto, con funcionalidades propuestas por el agente para que las apruebes"
---
<!-- Generado por scripts/sync-codex.mjs desde .claude/: edita la fuente y vuelve a ejecutarlo. -->
Uso: `$roadmap [revisar]`

NO escribas código. Este comando solo produce `docs/roadmap.md` y no autoriza a implementar nada. Modo pedido: lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)

1. Lee `AGENTS.md`, `docs/constitution.md`, `MEMORY.md`, el código, el README, los TODO y los issues (si puedes) y el roadmap previo si existe (también `docs/roadmap.template.md`: fusiónalo conservando lo de la persona).
2. En un proyecto adoptado, registra primero en «Hecho» lo que ya está hecho, con evidencia (`archivo:línea` o commit). Lo que no puedas comprobar, no lo des por hecho.
3. Pregunta solo lo que es de la persona (meta del proyecto y prioridades), UNA pregunta cada vez.
4. Propón hitos por resultado observable para el usuario, no por tecnología, cada uno con su línea `R#`, su origen (`persona` o `existente`) y «listo cuando».
5. Propón de 3 a 6 funcionalidades tuyas coherentes con el proyecto, cada una con problema, usuario, evidencia y esfuerzo, marcadas `propuesta` en «Propuestas del agente (sin aprobar)». No entran en Ahora/Siguiente/Después hasta que la persona las aprueba.
6. No inventes fechas, métricas ni compromisos.
7. Muestra el borrador y escribe solo con aprobación, siguiendo la estructura de `docs/roadmap.md` y sin dejar `[corchetes]`.

Con `revisar`: contrasta cada `R#` con el código y `git log`, mueve a «Hecho» solo lo que tenga evidencia, señala lo que ya no encaja y vuelve a proponer.
