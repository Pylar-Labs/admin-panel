#!/usr/bin/env node
// Validación inicial del proyecto. Sin dependencias: `node scripts/check-setup.mjs`
// Sale con código 1 si falta algo BLOQUEANTE. Con --hook imprime un aviso para el agente.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { homedir } from 'node:os';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hookMode = process.argv.includes('--hook');
const read = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : null);

const blocking = [];
const warnings = [];

// 1) Archivos obligatorios
for (const f of ['AGENTS.md', 'CLAUDE.md', 'MEMORY.md', 'docs/constitution.md', 'docs/roadmap.md', 'odd/tasks/_template.md']) {
  if (!existsSync(join(root, f))) blocking.push(`Falta el archivo ${f}`);
}

// 2) Placeholders [ASÍ] sin completar (se ignoran enlaces markdown [txt](url) y casillas [ ] / [x])
const placeholder = /\[(?!\s?\]|x\])[^\]\n]+\](?!\()/gi;
const roadmapPlaceholder = /(?<![\w/.\]\\])\[(?!\s?\]|x\]|[SML]\])[^\]\n]+\](?!\(|\/|\w|\.\w)/gi;
for (const f of ['AGENTS.md', 'MEMORY.md', 'docs/constitution.md', 'docs/roadmap.md']) {
  const txt = read(f);
  if (!txt) continue;
  // El roadmap cita evidencia con corchetes legítimos (app/[slug]/page.tsx, `[id]`, esfuerzo [M]).
  const n = f === 'docs/roadmap.md'
    ? (txt.replace(/`[^`\n]*`/g, '').match(roadmapPlaceholder) || []).length
    : (txt.match(placeholder) || []).length;
  if (n) blocking.push(`${f}: ${n} placeholder(s) [ENTRE CORCHETES] sin completar`);
}

// 2b) Archivos *.template.md pendientes de fusionar (proyectos existentes adoptados con adopt.mjs)
for (const f of ['AGENTS.template.md', 'MEMORY.template.md', 'docs/constitution.template.md', 'docs/roadmap.template.md']) {
  if (existsSync(join(root, f))) blocking.push(`${f} pendiente: fusiónalo en ${f.replace('.template', '')} y bórralo (lo hace /init-project)`);
}

// 2c) Roadmap y diseño: etapas obligatorias del inicio
const roadmap = read('docs/roadmap.md');
const vivas = (roadmap || '').replace(/^## Descartado[\s\S]*?(?=^## |(?![\s\S]))/gm, '');
if (roadmap !== null && !/^\s*(?:[-*] (?:\[[ x]\] )?\**|\*\*)R\d+\b/im.test(vivas)) blocking.push('docs/roadmap.md no tiene ninguna línea R# (corre /roadmap)');
const sinInterfaz = /^[\s>*-]*Interfaz\**[ \t]*:[ \t*`]*no[ \t*`]*\.?[ \t]*\r?$/im.test(read('AGENTS.md') || '');
if (!sinInterfaz && !existsSync(join(root, 'docs/design.md'))) blocking.push('Falta docs/design.md: corre /design, o si el proyecto no tiene interfaz escribe `- Interfaz: no` en AGENTS.md');
if (existsSync(join(root, 'docs/design.md')) && !existsSync(join(root, 'docs/design/signature.json'))) warnings.push('docs/design.md sin docs/design/signature.json: corre /design para generarlo (lo valida scripts/design-check.mjs)');

// 3) Líneas máximas recomendadas
const lines = (f) => (read(f) || '').split('\n').length;
if (lines('AGENTS.md') > 110) warnings.push(`AGENTS.md tiene ${lines('AGENTS.md')} líneas (recomendado ≤ ~100 con el protocolo ODD)`);
if (lines('MEMORY.md') > 50) warnings.push(`MEMORY.md tiene ${lines('MEMORY.md')} líneas (máx. ~50): resúmelo`);

// 4) Memoria aún en estado inicial
if ((read('MEMORY.md') || '').includes('recién creado desde la plantilla')) {
  blocking.push('MEMORY.md sigue en estado inicial: actualiza "Estado actual"');
}

// 5) Entorno (solo avisos)
if (!process.env.CONTEXT7_API_KEY) warnings.push('Variable de entorno CONTEXT7_API_KEY no definida (Context7 no funcionará)');
if (!existsSync(join(root, '.git'))) {
  warnings.push('No es un repositorio git (ejecuta `git init`)');
} else {
  // Protección: un proyecto copiado de la plantilla no debe apuntar al repo de la plantilla
  try {
    const origin = execSync('git remote get-url origin', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (/plantilla-agentes-odd/i.test(origin) && basename(root) !== 'plantilla-agentes-odd') {
      blocking.push(`origin apunta al repo de la plantilla (${origin}). Cámbialo: git remote set-url origin <TU-REPO> (o borra .git y haz git init)`);
    }
  } catch {
    warnings.push('Sin remote "origin" configurado (crea el repo con `gh repo create`)');
  }
}

// 5b) Optimización de tokens (opcional: solo avisos, ver README "Optimización de tokens")
const sh = (cmd) => { try { return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return null; } };
const userSettings = (() => { try { return readFileSync(join(homedir(), '.claude', 'settings.json'), 'utf8'); } catch { return ''; } })();
const anySettings = userSettings + (read('.claude/settings.json') || '') + (read('.claude/settings.local.json') || '');
// Segundo intento con sh: en Windows el hook y los comandos reescritos corren en Git Bash, cuyo PATH puede diferir del de cmd.
const gain = sh('rtk gain') ?? sh('sh -c "rtk gain"');
if (gain === null || !/Token Savings|No tracking data/i.test(gain)) {
  warnings.push('rtk no disponible o es otro paquete "rtk" (opcional: `winget install rtk-ai.rtk` o `brew install rtk`; luego `rtk init -g`)');
} else if (!/"rtk hook/.test(userSettings)) {
  warnings.push('rtk instalado pero sin hook en ~/.claude/settings.json (ejecuta `rtk init -g`; si no lo parchea, añade el hook a mano)');
}
if (!/"ponytail@ponytail"\s*:\s*true/.test(anySettings)) {
  warnings.push('ponytail no habilitado (opcional: `/plugin marketplace add DietrichGebert/ponytail` y `/plugin install ponytail@ponytail`)');
}
if (existsSync(join(root, 'graphify-out')) && sh('graphify --help') === null) {
  warnings.push('Hay graphify-out/ pero el CLI `graphify` no está instalado (`uv tool install graphifyy`)');
}

// 5b2) Agentes del equipo (opcional): si hay .claude/agents, el hook del tester debe existir y poder ejecutarse
if (existsSync(join(root, '.claude/agents/tester.md')) && !existsSync(join(root, '.claude/hooks/tests_only.mjs'))) {
  warnings.push('.claude/agents/tester.md necesita .claude/hooks/tests_only.mjs (sin él el tester podría editar código; copia el hook desde la plantilla)');
}

// 5b3) Diseño (solo aviso): proyectos con UI sin la skill frontend-design
const gradle = (read('app/build.gradle.kts') || read('app/build.gradle') || '');
const isAndroid = /com\.android\.application/.test(gradle) || existsSync(join(root, 'app/src/main/AndroidManifest.xml'));
const hasUi = isAndroid || existsSync(join(root, 'index.html')) || existsSync(join(root, 'src/index.html')) || /"(react|vue|svelte|next|nuxt|astro|solid-js|@angular\/core|tailwindcss)"/.test(read('package.json') || '');
if (hasUi && !isAndroid && !/"frontend-design@[^"]+"\s*:\s*true/.test(anySettings)) {
  warnings.push('Skill frontend-design no habilitada (opcional: `/plugin install frontend-design@claude-plugins-official`; ver README "Diseño UX/UI")');
}

// 5b4) Orquestador: necesita su hook de escritura y el verificador
if (existsSync(join(root, '.claude/agents/orchestrator.md'))) {
  if (!existsSync(join(root, '.claude/hooks/write_guard.mjs'))) warnings.push('.claude/agents/orchestrator.md necesita .claude/hooks/write_guard.mjs (sin él podría escribir código; copia el hook desde la plantilla)');
  const faltan = ['verifier', 'project-init', 'designer', 'researcher', 'implementer', 'tester', 'reviewer', 'security'].filter((a) => !existsSync(join(root, `.claude/agents/${a}.md`)));
  if (faltan.length) warnings.push(`El orquestador delega en agentes que faltan en .claude/agents/: ${faltan.join(', ')} (copia desde la plantilla o corre adopt.mjs --update)`);
}

// 5c) Lint/formato en proyectos JS/TS (solo aviso)
const pkg = read('package.json');
if (pkg && !/"(oxlint|eslint|@biomejs\/biome)"/.test(pkg)) {
  warnings.push('package.json sin linter (oxlint/eslint/biome): recomendado `oxlint` + `oxfmt` (ver README "Lint y formato"); pídeselo al agente o corre /init-project');
}

// 5d) Seguridad (solo avisos, ver README "Seguridad")
const projSettings = read('.claude/settings.json') || '';
if (!/"deny"\s*:\s*\[\s*"/.test(projSettings)) warnings.push('.claude/settings.json sin reglas permissions.deny (secretos, rm -rf…): ver README "Seguridad"');
if (!projSettings.includes('guard.mjs')) warnings.push('Falta el hook PreToolUse scripts/guard.mjs en .claude/settings.json (desde la plantilla: adopt.mjs <ruta> --update)');
if (/@latest/.test((read('.mcp.json') || '') + (read('opencode.json') || ''))) warnings.push('MCP con @latest en .mcp.json/opencode.json: fija una versión (riesgo de cadena de suministro)');
if (!(read('AGENTS.md') || '').includes('## Seguridad')) warnings.push('AGENTS.md sin sección "## Seguridad": cópiala de la plantilla (ver README "Seguridad")');
if (sh('gitleaks version') === null) warnings.push('gitleaks no instalado: guard.mjs no escaneará secretos antes de cada commit (`winget install Gitleaks.Gitleaks` o `brew install gitleaks`)');
if (!/"sandbox"\s*:\s*\{[^}]*"enabled"\s*:\s*true/.test(anySettings)) {
  warnings.push(process.platform === 'win32' ? 'Sin sandbox: Windows nativo no lo soporta (usa WSL2 o managed settings, ver README "Seguridad")' : 'Sandbox desactivado: actívalo con sandbox.enabled (ver README "Seguridad")');
}

// 6) Features ODD (informativo): documentos con tareas pendientes
const dir = join(root, 'odd/tasks');
const docs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('_')) : [];
let info = docs.length ? 'Features ODD: ' + docs.join(', ') : 'Sin features en curso: describe el resultado que quieres (o usa /odd <encargo>).';
for (const f of docs) {
  const n = (read('odd/tasks/' + f)?.match(/^\s*- \[ \]/gm) || []).length;
  if (n) info += '\n  ℹ ' + f + ': ' + n + ' tarea(s) pendiente(s). Reanuda leyendo el documento completo y reconcilia con git diff.';
}

const ok = blocking.length === 0;

if (hookMode) {
  if (!ok) {
    console.log('⛔ SETUP INCOMPLETO. Antes de desarrollar, ejecuta el comando /init-project y completa lo pendiente:');
    blocking.forEach((b) => console.log(`- ${b}`));
    console.log('No escribas código de producción hasta que `node scripts/check-setup.mjs` pase.');
  } else {
    console.log('✅ Setup del proyecto completo. ' + info);
  }
  process.exit(0);
}

console.log(ok ? '✅ Setup completo.' : '⛔ Setup incompleto:');
blocking.forEach((b) => console.log(`  ✗ ${b}`));
warnings.forEach((w) => console.log(`  ⚠ ${w}`));
console.log(`  ℹ ${info}`);
process.exit(ok ? 0 : 1);
