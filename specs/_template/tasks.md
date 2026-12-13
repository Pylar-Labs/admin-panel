# Tareas NNN — <Nombre>
> Tareas pequeñas, ordenadas, verificables. Cada una referencia sus RF y termina con tests en verde.
> `[P]` = puede hacerse en paralelo con otras `[P]` de la misma tanda, solo si **no comparten archivos**.
> Formato: `- [ ] Tn (RF-x) [P] {archivos: a.ts, b.ts} [dep: T1]: descripción`
> - `{archivos: …}` es obligatorio en las `[P]`: lo usa `/implement` para detectar solapes.
> - `[dep: …]` lista las tareas que deben estar hechas antes (si no hay, se asume el orden de la lista).
> - `[haiku]` (opcional) = tarea mecánica y pequeña, validada por su test: `/implement` puede delegarla a un agente Haiku. Sin marca, la hace el modelo de la sesión. Úsala solo si el test la valida de verdad y no hay decisiones de diseño.

- [ ] T1 (RF-1) {archivos: tests/a.test.ts}: Escribir test que falla para <comportamiento>.
- [ ] T2 (RF-1) {archivos: src/a.ts} [dep: T1]: Implementar <función> hasta poner T1 en verde.
- [ ] T3 (RF-2) [P] {archivos: src/b.ts, tests/b.test.ts}: …
- [ ] T4 (RF-3) [P] {archivos: src/c.ts, tests/c.test.ts}: …
- [ ] T5 [dep: T2, T3, T4]: Verificación final (tests + prueba manual/MCP) y criterios de finalización de la spec.
- [ ] T6 [dep: T5]: Actualizar `MEMORY.md` (y proponer cambios a `AGENTS.md` si hay reglas nuevas).
