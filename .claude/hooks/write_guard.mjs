#!/usr/bin/env node
// Hook PreToolUse: solo deja escribir en las rutas indicadas como argumentos.
// Uso: node "${CLAUDE_PROJECT_DIR}/.claude/hooks/write_guard.mjs" docs odd MEMORY.md
// Cada argumento es una carpeta o un archivo relativo a la raíz. exit 2 bloquea.
// Flag --main-only: solo restringe al hilo principal; las llamadas de subagentes (JSON con agent_id) pasan.
// Úsalo en el hook del orquestador: así no hereda sus límites ningún subagente, aunque Claude Code registre
// ese hook para toda la sesión. Cada subagente se limita con su PROPIO hook (sin --main-only) en su frontmatter.
import { resolve, relative, sep } from 'node:path';

let data = {};
try {
  data = JSON.parse(await new Promise((ok) => { let s = ''; process.stdin.on('data', (c) => (s += c)).on('end', () => ok(s)); }));
} catch { /* sin JSON válido no hay ruta: se bloquea abajo */ }

const args = process.argv.slice(2);
if (args.includes('--main-only') && data.agent_id) process.exit(0); // llamada de un subagente: no es asunto de este guard

const allowed = args.filter((a) => !a.startsWith('--')).map((a) => a.replaceAll('\\', '/').replace(/\/+$/, ''));
const file = data.tool_input?.file_path;
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const rel = file ? relative(resolve(root), resolve(root, file)).split(sep).join('/') : '';
const ok = file && allowed.some((a) => rel === a || rel.startsWith(a + '/'));

if (!ok) {
  console.error(`Bloqueado por el hook: aquí solo se puede escribir en ${allowed.join(', ')} y se intentó escribir en ${rel || '(ruta desconocida)'}. El código y los tests los escriben implementer y tester: delega.`);
  process.exit(2);
}
