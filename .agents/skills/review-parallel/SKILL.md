---
name: review-parallel
description: "Lanza en paralelo los revisores (código, seguridad, verificación, tests) sobre los cambios actuales"
---
<!-- Generado por scripts/sync-codex.mjs desde .claude/: edita la fuente y vuelve a ejecutarlo. -->
Uso: `$review-parallel [odd/tasks/<feature>.md]`

Revisión en paralelo de los cambios actuales (lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada) o la feature activa).

Lanza en UN solo mensaje, como llamadas simultáneas al tool `Agent` (no editan nada):
1. `reviewer`: errores, specs y calidad del diff.
2. `security`: aplicación, cadena de suministro, agentes y MCP.
3. `verifier`: ejecuta el procedimiento de `/verify` (tests, lint, `S#` por `S#`, constitución, UI si aplica).
4. Un segundo `reviewer`, limitado a esto: ¿cada `S#` del documento de feature tiene un test que fallaría si se incumpliera?

Usa el modelo definido en cada agente. Solo si pides `rápido` o `barato`, pasa `model: "haiku"`.

Cada agente recibe un prompt autocontenido: ruta del documento de feature, `docs/constitution.md`, `AGENTS.md`, cómo obtener el diff (`git diff`, más los archivos sin seguimiento de `git status`) y «informa, no arregles». Si el plugin `ecc` está instalado y el stack tiene un revisor específico (p. ej. `ecc:typescript-reviewer`, `ecc:python-reviewer`), puede sustituir al primer `reviewer`.

«Solo lectura» es una instrucción, no un control: estos agentes tienen Bash. Al volver, ejecuta `git status --short` (comparado con el estado previo) y avisa si algún revisor modificó archivos.

Consolida en un único informe ordenado por gravedad: qué falla, dónde (`archivo:línea`), qué no se pudo comprobar. Elimina duplicados entre revisores. No arregles nada sin preguntar.

Cierre: el informe consolidado solo vive en el chat. Avisa: «No hagas `/clear` hasta arreglar los hallazgos.»
