#!/usr/bin/env node
// Genera la capa de Codex (OpenAI) desde la fuente única `.claude/`:
//   .claude/agents/*.md   → .codex/agents/<nombre>.toml        (subagentes; el orchestrator no: su rol lo hace el hilo principal)
//   .claude/commands/*.md → .agents/skills/<nombre>/SKILL.md   (los custom prompts de Codex están obsoletos; las skills se invocan con $nombre)
// Uso: node scripts/sync-codex.mjs          escribe los archivos
//      node scripts/sync-codex.mjs --check  sale con 1 si lo generado está desactualizado (no escribe)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const GEN = 'Generado por scripts/sync-codex.mjs desde .claude/: edita la fuente y vuelve a ejecutarlo.';

// Frontmatter plano `clave: valor` (los hooks anidados del agente se ignoran: en Codex los cubre scripts/codex-role-guard.mjs).
function parse(file) {
  const m = readFileSync(file, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: sin frontmatter`);
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-z-]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2];
  }
  return { fm, body: m[2].trim() };
}

const files = new Map();
const list = (dir) => readdirSync(join(root, dir)).filter((f) => f.endsWith('.md') && !f.startsWith('_'));

for (const f of list('.claude/agents')) {
  const { fm, body } = parse(join(root, '.claude/agents', f));
  if (fm.name === 'orchestrator') continue;
  if (body.includes("'''")) throw new Error(`${f}: contiene ''' y rompe el TOML`);
  // read-only solo si el agente no puede escribir ni ejecutar nada; los demás necesitan workspace-write (tests, git...).
  const sandbox = /\b(Edit|Write|Bash)\b/.test(fm.tools ?? '') ? 'workspace-write' : 'read-only';
  files.set(`.codex/agents/${fm.name}.toml`,
    `# ${GEN}\nname = ${JSON.stringify(fm.name)}\ndescription = ${JSON.stringify(fm.description)}\nsandbox_mode = "${sandbox}"\ndeveloper_instructions = '''\n${body}\n'''\n`);
}

for (const f of list('.claude/commands')) {
  const { fm, body } = parse(join(root, '.claude/commands', f));
  const name = f.replace(/\.md$/, '');
  const text = body.replaceAll('$ARGUMENTS', 'lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)');
  files.set(`.agents/skills/${name}/SKILL.md`,
    `---\nname: ${name}\ndescription: ${JSON.stringify(fm.description)}\n---\n<!-- ${GEN} -->\n${fm['argument-hint'] ? `Uso: \`$${name} ${fm['argument-hint']}\`\n\n` : ''}${text}\n`);
  // Eran comandos de barra: solo se ejecutan si la persona los nombra.
  files.set(`.agents/skills/${name}/agents/openai.yaml`, `policy:\n  allow_implicit_invocation: false\n`);
}

let stale = 0;
for (const [rel, content] of files) {
  const path = join(root, rel);
  if (existsSync(path) && readFileSync(path, 'utf8').replace(/\r\n/g, '\n') === content) continue;
  stale++;
  if (!check) { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, content); }
}
console.log(check ? (stale ? `✗ ${stale} archivo(s) de Codex desactualizados: ejecuta node scripts/sync-codex.mjs` : `✓ ${files.size} archivos de Codex al día`)
  : `sync-codex: ${files.size} archivos, ${stale} escritos`);
process.exit(check && stale ? 1 : 0);
