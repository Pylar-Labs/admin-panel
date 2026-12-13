---
description: Redacta una especificación nueva (SDD paso 2). NO escribe código
argument-hint: <idea inicial de la funcionalidad>
---
NO escribas código en ningún momento. Vamos a redactar la especificación de una nueva funcionalidad.
Lee `docs/constitution.md`, `@MEMORY.md` y las specs existentes en `specs/`.

Idea inicial: $ARGUMENTS

Tu trabajo:
1. Hazme preguntas de UNA en UNA para eliminar ambigüedades (casos límite, comportamiento con errores, qué queda fuera). Máximo 5.
2. Con mis respuestas, crea `specs/NNN-nombre/spec.md` (NNN = siguiente número libre) usando la estructura de `specs/_template/spec.md`: criterios en notación EARS, dudas abiertas como [NECESITA ACLARACIÓN].
3. Solo el QUÉ y el POR QUÉ. Nada de stack, arquitectura ni nombres de archivos: eso irá en el plan.

Cierre: cuando `spec.md` esté escrito (no durante las preguntas), avisa: «Spec escrita. Haz `/clear` (así `/clarify` revisa con contexto limpio) y sigue con `/clarify specs/NNN-nombre/spec.md`.»
