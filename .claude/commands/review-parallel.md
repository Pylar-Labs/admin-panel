---
description: Lanza en paralelo los revisores (código, seguridad, tests, spec) sobre los cambios actuales
argument-hint: [carpeta de la spec]
---
Revisión en paralelo de los cambios actuales ($ARGUMENTS o la spec activa).

Lanza en UN solo mensaje, como llamadas simultáneas al tool `Agent` (solo lectura, no editan nada):
1. `ecc:code-reviewer`: calidad y mantenibilidad del diff.
2. `ecc:security-reviewer`: secretos, inyección, entrada de usuario, datos sensibles.
3. `ecc:pr-test-analyzer`: ¿los tests cubren los criterios de aceptación de `spec.md`?
4. `general-purpose`: ejecuta el procedimiento de `/verify` (tests, lint, RF por RF, constitución, UI con Chrome DevTools si aplica).

Modelo de cada agente (parámetro `model` del tool `Agent`): `ecc:pr-test-analyzer` y `general-purpose` con `model: "haiku"` (trabajo mayormente mecánico); `ecc:code-reviewer` y `ecc:security-reviewer` sin `model` (heredan el de la sesión, Sonnet): un falso negativo en código o seguridad sale caro. Si pides `rápido` o `barato`, el usuario autoriza Haiku también en los otros dos.

Cada agente recibe un prompt autocontenido: rutas de `spec.md`, `docs/constitution.md`, `AGENTS.md`, cómo obtener el diff (`git diff`) y "informa, no arregles". Si el plugin `ecc` no está instalado y existe `.claude/agents/reviewer.md`, usa `reviewer` (solo lectura, contexto fresco) en lugar de `ecc:code-reviewer`. Si el stack no encaja con un revisor, sustitúyelo por el específico (p.ej. `ecc:typescript-reviewer`, `ecc:python-reviewer`).

Al volver, consolida en un único informe ordenado por gravedad: qué falla, dónde (`archivo:línea`), qué no se pudo comprobar. Elimina duplicados entre revisores. No arregles nada sin preguntar.

Cierre: el informe consolidado solo vive en el chat. Avisa: «No hagas `/clear` hasta arreglar los hallazgos.»
