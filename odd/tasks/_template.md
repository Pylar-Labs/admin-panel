# ODD <nombre-de-la-feature>
Estado: <planificado | en curso | parcial | hecho> · Rama: <feature/...> · Entrega: <ask-on-risk | single-pr | auto-chain>
Siguiente paso: <una línea>

## Specs
> Qué se quiere, con las palabras exactas de la persona (mensajes de error, ejemplos, textos de UI) citados tal cual.
- S1: <comportamiento observable>. Ejemplo: `<entrada>` → `<salida>`. Check: `<comando>`.
- S2: …

## Tasks
> Una línea por tarea. Casilla `[x]` solo con prueba observada. Riesgo: passive | medium | high (ver AGENTS.md).
- [ ] T1 (S1) riesgo:medium ruta:inline {archivos: src/a.ts, tests/a.test.ts} commit: —
- [ ] T2 (S2) riesgo:high ruta:delegada {archivos: src/b.ts} commit: —

## Verification
> Comandos exactos que el implementador corre y reporta como `<comando>: <resultado observado>`.
- `<comando de tests>`
- `<lint / formato>`

## Known environmental failures
> Tests ya rotos en la base (nombre exacto). Cualquier otro fallo deja la unidad en `partial`.
- (ninguno)

## Log
> Siempre último. L1 = petición original, literal. Después: correcciones, evidencias (RED/GREEN), decisiones y porqué.
- L1: "<petición original de la persona, literal>"
