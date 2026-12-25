#!/usr/bin/env node
// Auditoría de solo lectura de plugins, skills, agentes, hooks y MCP habilitados.
// Sin dependencias. Uso: node scripts/audit-tools.mjs [--json] · Prueba: node scripts/audit-tools.mjs --self-test
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const DAY = 86400000;
// Plugins cuyo choque con la plantilla ya está comprobado.
const CONFLICTS = {
  ecc: 'el hook GateGuard bloquea el primer Bash y la primera edición de cada archivo (se apaga con ECC_GATEGUARD=off) y sus flujos plan/feature-dev/orch-* compiten con /odd',
  superpowers: 'obliga a invocar skills antes de responder y a pasar por brainstorming y planes',
};
const RISKY_EVENTS = ['PreToolUse', 'Stop', 'SubagentStop', 'UserPromptSubmit', 'PermissionRequest'];

const list = (dir) => (existsSync(dir) ? readdirSync(dir).sort() : []);
const norm = (path) => {
  const p = resolve(path).replace(/\\/g, '/');
  return process.platform === 'win32' ? p.toLowerCase() : p;
};

function frontMatter(file) {
  const block = readFileSync(file, 'utf8').replace(/\r/g, '').match(/^\uFEFF?---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const fm = {};
  let key;
  for (const line of block.split('\n')) {
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (pair) {
      key = pair[1];
      fm[key] = pair[2].replace(/^[>|][-+]?\s*$/, '');
    } else if (key && /^\s+\S/.test(line)) fm[key] = `${fm[key]} ${line.trim()}`.trim();
  }
  for (const k of Object.keys(fm)) fm[k] = fm[k].replace(/^(["'])(.*)\1$/, '$2');
  return fm;
}

// Skills, comandos y agentes de una carpeta, con lo que cuesta anunciarlos al modelo.
function items(base) {
  const read = (type, name, file) => {
    const fm = frontMatter(file);
    const hidden = fm['disable-model-invocation'] === 'true';
    const shown = fm.name || name;
    return { type, name: shown, tokens: hidden ? 0 : Math.ceil(`${shown}: ${fm.description ?? ''}`.length / 4) };
  };
  const skills = list(join(base, 'skills'))
    .filter((d) => existsSync(join(base, 'skills', d, 'SKILL.md')))
    .map((d) => read('skill', d, join(base, 'skills', d, 'SKILL.md')));
  const flat = (type) => {
    const dir = join(base, `${type}s`);
    return list(dir).filter((f) => f.endsWith('.md')).map((f) => read(type, f.slice(0, -3), join(dir, f)));
  };
  return [...skills, ...flat('command'), ...flat('agent')];
}

// Solo el nombre del paquete: los argumentos de un MCP pueden llevar tokens.
function mcpPackage({ command = '', args = [] }) {
  let words = [command, ...args].map(String);
  // "npx -y paquete" escrito entero en `command` (solo si empieza por un lanzador: una ruta puede llevar espacios).
  if (/^\s*(cmd(\.exe)?|npx|uvx)\s/i.test(words[0])) words = [...words[0].trim().split(/\s+/), ...words.slice(1)];
  const base = (w = '') => w.split(/[\\/]/).pop().toLowerCase().replace(/\.(cmd|exe)$/, '');
  if (base(words[0]) === 'cmd') words = words.slice(words.findIndex((w) => /^\/[ck]$/i.test(w)) + 1);
  const runner = base(words[0]);
  if (runner !== 'npx' && runner !== 'uvx') return null;
  let name = null;
  for (let i = 1; i < words.length; i++) {
    if (runner === 'uvx' && ['-p', '--python'].includes(words[i])) { i++; continue; } // versión de Python, no el paquete
    if (['-p', '--package', '--from'].includes(words[i])) name = words[i + 1];
    else if (['-y', '--yes', '-q', '--quiet', '--no-install', '--prefer-online', '--prefer-offline'].includes(words[i])) continue;
    else if (!words[i].startsWith('-')) name = words[i];
    break; // una opción desconocida podría llevar un secreto como valor
  }
  if (!/^(@[\w.-]+\/)?[\w.-]+((@|==)[\w.^~*-]+)?$/.test(name ?? '')) return { runner, name: '(no identificado)', pinned: false };
  return { runner, name, pinned: /.(@|==)v?\d+\.\d+/.test(name) };
}

function audit({ root, config, state, now = Date.now() }) {
  const errors = [];
  const findings = [];
  const add = (level, text) => findings.push({ level, text });
  const json = (file) => {
    if (!existsSync(file)) return {};
    try {
      return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) ?? {};
    } catch {
      // Sin e.message: V8 cita un trozo del archivo, que puede ser un secreto.
      errors.push(`JSON inválido o ilegible: ${file}`);
      return {};
    }
  };

  const projectDir = join(root, '.claude');
  const settings = [
    ['usuario', json(join(config, 'settings.json'))],
    ['proyecto', json(join(projectDir, 'settings.json'))],
    ['local', json(join(projectDir, 'settings.local.json'))],
  ];
  const merged = (key) => Object.assign({}, ...settings.map(([, s]) => s[key]));
  const enabled = merged('enabledPlugins');
  const overrides = merged('skillOverrides');
  const disabledMcp = settings.flatMap(([, s]) => s.disabledMcpjsonServers ?? []);

  const stateData = json(state);
  const projectState = Object.entries(stateData.projects ?? {}).find(([path]) => norm(path) === norm(root))?.[1] ?? {};
  const usage = Object.entries(stateData.skillUsage ?? {}).map(([name, v]) => [name, v.usageCount ?? 0]);

  const mcp = [];
  const addMcp = (origin, servers, off = []) => {
    for (const [name, server] of Object.entries(servers ?? {})) {
      const pkg = mcpPackage(server ?? {});
      const type = pkg ? `${pkg.runner} ${pkg.name}` : server?.url ? server.type || 'http' : 'stdio';
      const active = !off.includes(name);
      mcp.push({ name, origin, type, active });
      if (active && pkg && !pkg.pinned) add('REVISAR', `MCP \`${name}\` (${origin}) ejecuta con ${pkg.runner} un paquete sin versión fija: ${pkg.name}`);
    }
  };
  addMcp('usuario', stateData.mcpServers);
  addMcp('local', projectState.mcpServers);
  addMcp('proyecto', json(join(root, '.mcp.json')).mcpServers, disabledMcp);

  const installed = json(join(config, 'plugins/installed_plugins.json')).plugins ?? {};
  const markets = json(join(config, 'plugins/known_marketplaces.json'));
  const catalogs = {};
  const catalog = (market) => (catalogs[market] ??= (() => {
    const { installLocation: dir, lastUpdated } = markets[market] ?? {};
    if (!dir) return { plugins: [] };
    const age = lastUpdated ? Math.max(0, Math.floor((now - Date.parse(lastUpdated)) / DAY)) : null;
    return { dir, age, plugins: json(join(dir, '.claude-plugin/marketplace.json')).plugins ?? [] };
  })());

  const plugins = [...new Set([...Object.keys(enabled), ...Object.keys(installed)])].sort().map((id) => {
    const at = id.lastIndexOf('@');
    const [name, market] = [id.slice(0, at), id.slice(at + 1)];
    const rank = { local: 3, project: 2, user: 1, managed: 0 };
    const entry = (installed[id] ?? [])
      .filter((e) => !e.projectPath || norm(e.projectPath) === norm(root))
      .sort((a, b) => (rank[b.scope] ?? 0) - (rank[a.scope] ?? 0))[0];
    const active = enabled[id] === true;
    const uses = usage.filter(([k]) => k.startsWith(`${name}:`)).reduce((sum, [, n]) => sum + n, 0);
    const { dir, age, plugins: listed = [] } = catalog(market);
    const item = listed.find((p) => p.name === name);
    let latest = item?.version;
    if (!latest && typeof item?.source === 'string') latest = json(join(dir, item.source, '.claude-plugin/plugin.json')).version;
    const row = { id, enabled: active, version: entry?.version ?? null, latest: latest ?? null, catalogAge: age ?? null, skills: 0, commands: 0, agents: 0, hooks: 0, events: [], tokens: 0, uses };
    const path = entry?.installPath;
    if (!path || !existsSync(path)) {
      if (active) add('REVISAR', `${id}: habilitado sin instalar`);
      return row;
    }

    const own = items(path);
    row.skills = own.filter((i) => i.type === 'skill').length;
    row.commands = own.filter((i) => i.type === 'command').length;
    row.agents = own.filter((i) => i.type === 'agent').length;
    row.tokens = own.reduce((sum, i) => sum + i.tokens, 0);

    const manifest = json(join(path, '.claude-plugin/plugin.json'));
    // `hooks` y `mcpServers` del manifiesto admiten ruta, lista u objeto en línea.
    const sources = (main, extra) => {
      const all = [join(path, main), ...[extra ?? []].flat().map((x) => (typeof x === 'string' ? join(path, x) : x))];
      return [...new Set(all.map((x) => (typeof x === 'string' ? resolve(x) : x)))].map((x) => (typeof x === 'string' ? json(x) : x));
    };
    for (const source of sources('hooks/hooks.json', manifest.hooks)) {
      for (const [event, groups] of Object.entries(source.hooks ?? source)) {
        if (!Array.isArray(groups)) continue;
        row.hooks += groups.reduce((sum, g) => sum + (g.hooks?.length ?? 0), 0);
        if (!row.events.includes(event)) row.events.push(event);
      }
    }
    if (!active) return row;

    for (const source of sources('.mcp.json', manifest.mcpServers)) addMcp(`plugin ${id}`, source.mcpServers ?? source);
    if (CONFLICTS[name]) add('CONFLICTO', `${id}: ${CONFLICTS[name]}`);
    else {
      const risky = row.events.filter((e) => RISKY_EVENTS.includes(e));
      if (risky.length) add('REVISAR', `${id}: hooks ${risky.join(', ')} que pueden interferir; léelos`);
    }
    if (row.tokens / Math.max(uses, 1) > 500) add('DESACTIVAR', `${id}: ~${row.tokens} tokens por sesión y ${uses} usos`);
    if (row.version && row.latest && row.version !== row.latest) add('ACTUALIZAR', `${id}: instalado ${row.version}, el catálogo tiene ${row.latest}`);
    if (age > 30) add('ACTUALIZAR', `${id}: el catálogo \`${market}\` tiene ${age} días sin actualizar`);
    return row;
  });

  const own = [['usuario', config], ['proyecto', projectDir]].flatMap(([origin, base]) => items(base).map((i) => {
    const off = i.type === 'skill' && ['off', 'user-invocable-only'].includes(overrides[i.name]);
    const uses = i.type === 'agent' ? null : (usage.find(([k]) => k === i.name)?.[1] ?? 0);
    return { ...i, origin, tokens: off ? 0 : i.tokens, uses };
  }));
  for (const i of own.filter((o) => o.origin === 'usuario')) {
    if (own.some((o) => o.origin === 'proyecto' && o.type === i.type && o.name === i.name)) {
      add('CONFLICTO', `${i.type} \`${i.name}\` existe en usuario y en proyecto`);
    }
  }
  for (const name of new Set(mcp.map((m) => m.name))) {
    const origins = mcp.filter((m) => m.name === name && m.active).map((m) => m.origin);
    if (origins.length > 1) add('CONFLICTO', `MCP \`${name}\` definido en varios orígenes: ${origins.join(', ')}`);
  }
  for (const [origin, s] of settings) {
    if (s.disableAllHooks) add('CONFLICTO', `disableAllHooks (${origin}): los controles de la plantilla no corren`);
    if ((s.permissions?.defaultMode ?? s.defaultMode) === 'bypassPermissions') add('CONFLICTO', `defaultMode: bypassPermissions (${origin}): se saltan los permisos`);
  }
  const hooks = settings.flatMap(([origin, s]) => Object.entries(s.hooks ?? {}).flatMap(([event, groups]) =>
    groups.map((g) => ({ origin, event, matcher: g.matcher ?? '*', count: g.hooks?.length ?? 0 }))));

  const order = ['CONFLICTO', 'DESACTIVAR', 'ACTUALIZAR', 'REVISAR'];
  findings.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  return { plugins, own, mcp, connectors: stateData.claudeAiMcpEverConnected ?? [], hooks, findings, errors };
}

function render({ plugins, own, mcp, connectors, hooks, findings, errors }) {
  const cell = (v) => String(v ?? '—').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const table = (head, rows) => (rows.length
    ? [head, head.map(() => '---'), ...rows].map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n')
    : 'Ninguno.');
  const bullets = (lines) => (lines.length ? lines.map((l) => `- ${l}`).join('\n') : 'Ninguno.');
  return [
    '# Auditoría de herramientas',
    ...(errors.length ? ['## Errores de lectura', bullets(errors)] : []),
    '## Plugins',
    table(['Plugin', 'Activo', 'Versión', 'Catálogo', 'Antigüedad (días)', 'Skills', 'Comandos', 'Agentes', 'Hooks', 'Tokens', 'Usos'],
      plugins.map((p) => [p.id, p.enabled ? 'sí' : 'no', p.version, p.latest, p.catalogAge, p.skills, p.commands, p.agents, p.hooks, p.tokens, p.uses])),
    '## Skills, comandos y agentes propios',
    table(['Tipo', 'Nombre', 'Origen', 'Tokens', 'Usos'], own.map((o) => [o.type, o.name, o.origin, o.tokens, o.uses])),
    '## MCP',
    table(['Nombre', 'Origen', 'Tipo', 'Activo'], mcp.map((m) => [m.name, m.origin, m.type, m.active ? 'sí' : 'no'])),
    '## Conectores de claude.ai (conectados alguna vez)',
    bullets(connectors),
    '## Hooks fuera de plugins',
    table(['Origen', 'Evento', 'Matcher', 'Nº'], hooks.map((h) => [h.origin, h.event, h.matcher, h.count])),
    '## Hallazgos',
    bullets(findings.map((f) => `**${f.level}** ${f.text}`)),
    '## Límites',
    bullets([
      'Tokens = caracteres/4 de `nombre: descripción`: es un techo. No incluye herramientas MCP ni lo que inyecten los hooks.',
      'Los usos salen de `skillUsage` (skills y comandos); el uso de agentes, hooks y MCP no se registra, así que 0 usos no prueba que sobren.',
      'La antigüedad y la versión son las del catálogo local, no las del repositorio remoto; sin versión en el catálogo no se compara.',
      'No se leen configuración gestionada por la organización ni las rutas propias de `skills`/`commands`/`agents` del manifiesto.',
    ]),
  ].join('\n\n');
}

function selfTest() {
  const tmp = mkdtempSync(join(tmpdir(), 'audit-tools-'));
  const put = (rel, data) => {
    const file = join(tmp, rel);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  };
  const skill = (name, desc, extra = '') => `---\nname: ${name}\ndescription: ${desc}\n${extra}---\ncuerpo\n`;
  const secret = 'valor-super-secreto';
  try {
    const root = join(tmp, 'proj');
    const config = join(tmp, 'cfg');
    const market = join(tmp, 'cfg/plugins/marketplaces/m');
    const installed = {};
    const plugin = (name, version = '1.0.0') => {
      installed[`${name}@m`] = [{ scope: 'user', installPath: join(tmp, 'cache', name), version }];
    };
    ['ecc', 'grande', 'hooky', 'apagado', 'reencendido', 'viejo'].forEach((n) => plugin(n));
    put('cache/ecc/skills/a/SKILL.md', skill('a', 'corta'));
    put('cache/ecc/.mcp.json', { mcpServers: { dup: { command: 'npx', args: ['-y', 'pkg-plugin@1.2.3'] } } });
    put('cache/grande/skills/g/SKILL.md', skill('g', '>\n  ' + 'x'.repeat(2400)));
    put('cache/grande/skills/oculta/SKILL.md', skill('oculta', 'y'.repeat(4000), 'disable-model-invocation: true\n'));
    put('cache/hooky/hooks/hooks.json', { hooks: { Stop: [{ hooks: [{ type: 'command', command: 'a' }] }] } });
    put('cache/hooky/.claude-plugin/plugin.json', { name: 'hooky', hooks: ['./hooks/hooks.json', './extra.json'], mcpServers: './m.json' });
    put('cache/hooky/extra.json', { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'b' }] }] } });
    put('cache/hooky/m.json', { deplugin: { command: 'uvx', args: ['herramienta'] } });
    put('cache/viejo/commands/c.md', 'sin front matter');
    put('cfg/plugins/installed_plugins.json', { plugins: installed });
    put('cfg/plugins/known_marketplaces.json', { m: { installLocation: market, lastUpdated: new Date(Date.now() - 40 * DAY).toISOString() } });
    put('cfg/plugins/marketplaces/m/.claude-plugin/marketplace.json', {
      plugins: [{ name: 'viejo', version: '2.0.0', source: './viejo' }, { name: 'grande', source: './grande' }],
    });
    put('cfg/plugins/marketplaces/m/grande/.claude-plugin/plugin.json', { version: '1.5.0' });
    put('cfg/settings.json', {
      enabledPlugins: { 'ecc@m': true, 'grande@m': true, 'hooky@m': true, 'apagado@m': true, 'reencendido@m': false, 'viejo@m': true, 'fantasma@m': true },
      disableAllHooks: true,
      hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: `echo ${secret}` }] }] },
    });
    put('proj/.claude/settings.json', { permissions: { defaultMode: 'bypassPermissions' }, enabledPlugins: { 'reencendido@m': false } });
    put('proj/.claude/settings.local.json', { enabledPlugins: { 'apagado@m': false, 'reencendido@m': true } });
    put('cfg/skills/repetida/SKILL.md', skill('repetida', 'u'));
    put('proj/.claude/skills/repetida/SKILL.md', skill('repetida', 'p'));
    put('proj/.claude/agents/ag.md', skill('ag', 'agente'));
    put('proj/.mcp.json', { mcpServers: { dup: { command: 'cmd', args: ['/c', 'npx', 'sin-version'], env: { TOKEN: secret } } } });
    put('state.json', {
      mcpServers: {
        remoto: { type: 'http', url: `https://x.example/${secret}`, headers: { Authorization: secret } },
        raro: { command: 'npx', args: ['--token', secret, 'paquete'] },
      },
      skillUsage: { 'ecc:a': { usageCount: 7 } },
      claudeAiMcpEverConnected: ['claude.ai Gmail'],
    });

    for (const [server, name, pinned] of [
      [{ command: 'uvx', args: ['-p', '3.12', 'mcp-server-x==1.0.0'] }, 'mcp-server-x==1.0.0', true],
      [{ command: 'cmd', args: ['/d', '/c', 'npx', 'paquete'] }, 'paquete', false],
      [{ command: 'npx -y paquete@1.0.0' }, 'paquete@1.0.0', true],
      [{ command: `npx --token ${secret} paquete` }, '(no identificado)', false],
    ]) {
      const got = mcpPackage(server);
      assert.deepEqual([got?.name, got?.pinned], [name, pinned], JSON.stringify(server).replace(secret, '***'));
    }
    const data = audit({ root, config, state: join(tmp, 'state.json') });
    const found = (level, text) => data.findings.some((f) => f.level === level && f.text.includes(text));
    const by = (name) => data.plugins.find((p) => p.id === `${name}@m`);
    [
      ['CONFLICTO', 'ecc@m'], ['CONFLICTO', 'MCP `dup`'], ['CONFLICTO', 'skill `repetida`'], ['CONFLICTO', 'disableAllHooks'],
      ['CONFLICTO', 'bypassPermissions'], ['DESACTIVAR', 'grande@m'], ['ACTUALIZAR', 'viejo@m'], ['ACTUALIZAR', '1.5.0'],
      ['ACTUALIZAR', '40 días'], ['REVISAR', 'fantasma@m'], ['REVISAR', 'hooky@m'], ['REVISAR', 'sin-version'], ['REVISAR', 'herramienta'],
    ].forEach(([level, text]) => assert.ok(found(level, text), `falta ${level}: ${text}`));
    assert.ok(!found('REVISAR', 'pkg-plugin'), 'un paquete con versión fija no es hallazgo');
    assert.ok(!found('DESACTIVAR', 'ecc@m'), 'un plugin usado y ligero no se desactiva');
    assert.equal(by('apagado').enabled, false, 'local gana a usuario (apaga)');
    assert.equal(by('reencendido').enabled, true, 'local gana a usuario y proyecto (enciende)');
    assert.equal(by('grande').skills, 2);
    assert.equal(by('grande').tokens, Math.ceil(`g: ${'x'.repeat(2400)}`.length / 4), 'disable-model-invocation no cuenta tokens');
    assert.equal(by('ecc').uses, 7);
    assert.equal(by('hooky').hooks, 2);
    assert.equal(data.connectors[0], 'claude.ai Gmail');
    assert.equal(data.hooks.length, 1);
    const out = render(data) + JSON.stringify(data);
    assert.ok(!out.includes(secret), 'env, headers, URL y argumentos de un MCP no se imprimen');

    put('proj/.mcp.json', `{"env": "${secret}",`);
    const broken = audit({ root, config, state: join(tmp, 'state.json') });
    assert.ok(broken.errors.some((e) => e.includes('.mcp.json')), 'un JSON roto se informa');
    assert.ok(!(render(broken) + JSON.stringify(broken)).includes(secret), 'el error de JSON no filtra contenido');
    console.log('audit-tools.mjs: self-test OK');
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv.includes('--self-test')) {
  selfTest();
} else {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const custom = process.env.CLAUDE_CONFIG_DIR;
  const config = custom || join(homedir(), '.claude');
  const data = audit({ root, config, state: join(custom || homedir(), '.claude.json') });
  console.log(process.argv.includes('--json') ? JSON.stringify(data, null, 2) : render(data));
}
