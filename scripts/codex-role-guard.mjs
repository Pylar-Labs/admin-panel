#!/usr/bin/env node
// Hook PreToolUse de Codex sobre apply_patch: limita dónde puede escribir cada subagente (equivale a los hooks
// por agente de .claude/agents/*.md, que Codex no tiene). El hilo principal (sin agent_type) no se restringe.
// exit 2 + motivo por stderr bloquea. Prueba: node scripts/codex-role-guard.mjs --self-test
import { readFileSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import assert from 'node:assert/strict';

// Rutas permitidas por rol; [] = solo lectura; un rol que no está aquí (implementer) no se restringe.
const RULES = {
  tester: [process.env.TESTS_DIR || 'tests'],
  designer: ['docs/design.md', 'docs/design', 'odd/tasks'],
  'project-init': ['AGENTS.md', 'MEMORY.md', 'docs/constitution.md', 'docs/roadmap.md', '.mcp.json', 'opencode.json', '.codex/config.toml'],
  researcher: [], reviewer: [], verifier: [], security: [],
};

// El parche llega como texto (o como objeto con el texto dentro): se leen las rutas de sus cabeceras.
export function patchFiles(ti) {
  const text = typeof ti === 'string' ? ti : (ti?.command ?? ti?.input ?? JSON.stringify(ti ?? ''));
  return [...String(text).matchAll(/^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+?)\s*$/gm)].map((m) => m[1]);
}

export function evaluate({ agent_type: role, tool_name: tool, tool_input: ti, cwd = process.cwd() }) {
  if (tool !== 'apply_patch' || !(role in RULES)) return null;
  const allowed = RULES[role];
  const files = patchFiles(ti);
  if (!files.length) return `${role} no puede escribir y no se pudieron leer las rutas del parche`;
  for (const f of files) {
    const rel = relative(resolve(cwd), resolve(cwd, f)).split(sep).join('/');
    if (!allowed.some((a) => rel === a || rel.startsWith(`${a}/`))) {
      return `${role} ${allowed.length ? `solo puede escribir en ${allowed.join(', ')}` : 'es de solo lectura'}; intentó escribir en ${rel}. Explícalo en tu respuesta en vez de editar`;
    }
  }
  return null;
}

if (process.argv.includes('--self-test')) {
  const p = (role, ...paths) => ({ agent_type: role, tool_name: 'apply_patch', cwd: '/r', tool_input: paths.map((x) => `*** Update File: ${x}\n@@\n-a\n+b`).join('\n') });
  assert.ok(evaluate(p('tester', 'src/a.js')), 'tester fuera de tests/');
  assert.ok(evaluate(p('tester', 'tests/a.js', 'src/b.js')), 'un archivo malo en un parche mixto');
  assert.equal(evaluate(p('tester', 'tests/a.js')), null);
  assert.ok(evaluate(p('tester', 'tests/../src/a.js')), 'escape con ..');
  assert.ok(evaluate(p('reviewer', 'docs/a.md')), 'reviewer es solo lectura');
  assert.equal(evaluate(p('designer', 'docs/design.md')), null);
  assert.equal(evaluate(p('designer', 'docs/design/mockups/a.html')), null, 'designer escribe maquetas');
  assert.equal(evaluate(p('project-init', 'docs/roadmap.md')), null, 'project-init escribe el roadmap');
  assert.ok(evaluate(p('security', 'src/a.js')), 'security es solo lectura');
  assert.ok(evaluate(p('designer', 'src/a.js')), 'designer no escribe código');
  assert.ok(evaluate(p('project-init', 'src/a.js')), 'project-init no escribe código');
  assert.equal(evaluate(p('implementer', 'src/a.js')), null, 'implementer sin restricción');
  assert.equal(evaluate({ tool_name: 'apply_patch', tool_input: '*** Add File: x', cwd: '/r' }), null, 'hilo principal sin restricción');
  assert.ok(evaluate({ agent_type: 'tester', tool_name: 'apply_patch', tool_input: {}, cwd: '/r' }), 'sin rutas legibles se bloquea');
  assert.equal(evaluate({ agent_type: 'tester', tool_name: 'Bash', tool_input: { command: 'ls' } }), null, 'solo apply_patch');
  console.log('codex-role-guard.mjs: 15 comprobaciones OK');
} else {
  let input;
  try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { console.error('[role-guard] Entrada no válida; se bloquea por seguridad.'); process.exit(2); }
  const reason = evaluate(input);
  if (reason) { console.error(`[role-guard] Bloqueado: ${reason}.`); process.exit(2); }
}
