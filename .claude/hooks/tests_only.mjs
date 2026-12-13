#!/usr/bin/env node
// Hook PreToolUse del agente tester: solo le deja escribir dentro de tests/ (o de $TESTS_DIR).
// Claude Code pasa por stdin un JSON con la herramienta; exit 2 bloquea y stderr le llega al agente.
import { resolve, relative, sep } from 'node:path';

let data = {};
try {
  data = JSON.parse(await new Promise((ok) => { let s = ''; process.stdin.on('data', (c) => (s += c)).on('end', () => ok(s)); }));
} catch { /* sin JSON válido no hay ruta: se bloquea abajo */ }

const file = data.tool_input?.file_path;
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const allowed = process.env.TESTS_DIR || 'tests';
const rel = file ? relative(resolve(root), resolve(root, file)) : '';

if (!file || rel.split(sep)[0] !== allowed) {
  console.error(`Bloqueado por el hook: el tester solo puede escribir en ${allowed}/ y ha intentado escribir en ${rel || '(ruta desconocida)'}. Explica el fallo en vez de arreglarlo.`);
  process.exit(2);
}
