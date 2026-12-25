#!/usr/bin/env node
// Valida las salidas de diseño (docs/design.md, maquetas y firma) y que no repitan las de otros proyectos.
// Uso: node scripts/design-check.mjs [--register]. Sin dependencias. Prueba: node scripts/design-check.mjs --self-test
// Historial: ODD_DESIGN_HISTORY o ~/.claude/odd-design-history.json.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const SIGNATURE = 'docs/design/signature.json';
const TEXT_FIELDS = ['project', 'direction', 'displayFont', 'bodyFont', 'accent', 'background', 'layout', 'shape'];
const DEFAULT_FONTS = ['inter', 'roboto', 'arial', 'helvetica', 'system-ui', 'space grotesk'];
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

const norm = (s) => String(s ?? '').trim().toLowerCase();
const fontName = (s) => norm(String(s ?? '').split(',')[0].replace(/["']/g, ''));

function rgb(hex) {
  const h = hex.slice(1);
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
}

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function hueAndChroma(hex) {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  const chroma = max - Math.min(r, g, b);
  if (!chroma) return { hue: 0, chroma };
  const sector = max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  return { hue: sector * 60, chroma };
}

function sharedTraits(a, b) {
  const traits = [];
  if (fontName(a.displayFont) === fontName(b.displayFont)) traits.push('fuente de título');
  if (HEX.test(a.accent) && HEX.test(b.accent)) {
    const [x, y] = [hueAndChroma(a.accent), hueAndChroma(b.accent)];
    const distance = Math.abs(x.hue - y.hue);
    // Croma y no saturación HSL: esta da valores altos en colores casi negros o casi blancos.
    if (x.chroma >= 0.25 && y.chroma >= 0.25 && Math.min(distance, 360 - distance) <= 25) traits.push('tono del acento');
  }
  // 0,18 es la luminancia donde contrastan igual el texto negro y el blanco.
  if (HEX.test(a.background) && HEX.test(b.background) && luminance(a.background) > 0.18 === luminance(b.background) > 0.18) traits.push('fondo claro/oscuro');
  if (norm(a.layout) === norm(b.layout)) traits.push('layout');
  if (norm(a.shape) === norm(b.shape)) traits.push('shape');
  return traits;
}

// null si no existe o no es un archivo (una carpeta daría EISDIR).
const read = (path) => (existsSync(path) && statSync(path).isFile() ? readFileSync(path, 'utf8') : null);

function readHistory(path) {
  const text = read(path);
  if (text === null) return [];
  try {
    const list = JSON.parse(text);
    if (Array.isArray(list) && list.every((e) => e && typeof e === 'object')) return list;
  } catch { /* se informa abajo */ }
  throw new Error(`Historial de diseño corrupto: ${path} (debe ser una lista JSON de firmas). No se ha modificado: arréglalo o muévelo a otro sitio.`);
}

function validate(root, history) {
  const errors = [];
  const md = read(join(root, 'docs/design.md'));
  if (md === null) errors.push('Falta docs/design.md (corre /design).');
  for (const file of ['docs/design/tokens.css', ...['a', 'b', 'c'].map((d) => `docs/design/directions/${d}.html`)]) {
    if (!existsSync(join(root, file))) errors.push(`Falta ${file}.`);
  }

  const raw = read(join(root, SIGNATURE));
  if (raw === null) return [...errors, `Falta ${SIGNATURE}.`];
  let sig;
  try {
    sig = JSON.parse(raw);
  } catch {
    return [...errors, `${SIGNATURE} no es JSON válido.`];
  }
  if (!sig || typeof sig !== 'object') return [...errors, `${SIGNATURE} debe ser un objeto.`];

  for (const field of TEXT_FIELDS) {
    if (typeof sig[field] !== 'string' || !sig[field].trim()) errors.push(`${SIGNATURE}: falta el campo "${field}".`);
  }
  for (const field of ['accent', 'background']) {
    if (sig[field] && !HEX.test(sig[field])) errors.push(`${SIGNATURE}: "${field}" debe ser un color #hex.`);
  }
  for (const field of ['displayFont', 'bodyFont', 'accent', 'background']) {
    const value = field.endsWith('Font') ? fontName(sig[field]) : norm(sig[field]);
    if (md !== null && value && !md.toLowerCase().includes(value)) errors.push(`docs/design.md no menciona ${field} (${value}).`);
  }

  const pairs = Array.isArray(sig.pairs) ? sig.pairs : [];
  if (!pairs.length) errors.push(`${SIGNATURE}: "pairs" está vacía; sin pares no se comprueba el contraste.`);
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every((c) => HEX.test(c))) errors.push(`${SIGNATURE}: par inválido ${JSON.stringify(pair)}; se espera ["#texto","#fondo"].`);
    else if (contrast(...pair) < 4.5) errors.push(`Contraste insuficiente: ${pair[0]} sobre ${pair[1]} = ${contrast(...pair).toFixed(2)}:1 (mínimo 4.5:1).`);
  }

  // Rutas normalizadas: `x`, `./x` y `dir//x` son la misma maqueta, y `..` no puede sacarla de su carpeta.
  const listed = (Array.isArray(sig.mockups) ? sig.mockups : []).map((m) => relative(root, resolve(root, String(m))).split(sep).join('/'));
  const mockups = [...new Set(listed)].filter((m) => {
    const inside = m.startsWith('docs/design/mockups/');
    if (!inside) errors.push(`${m}: las maquetas deben estar dentro de docs/design/mockups/.`);
    return inside;
  });
  if (mockups.length < 3) errors.push(`${SIGNATURE}: se necesitan al menos 3 maquetas en "mockups".`);
  for (const file of [...mockups, ...['a', 'b', 'c'].map((d) => `docs/design/directions/${d}.html`)]) {
    const path = resolve(root, file);
    const html = read(path);
    if (html === null && existsSync(path)) {
      errors.push(`${file} es una carpeta, no un archivo HTML.`);
    } else if (html === null) {
      if (mockups.includes(file)) errors.push(`Falta la maqueta ${file}.`);
    } else if (!/<meta[^>]+name=["']?viewport/i.test(html.replace(/<!--[\s\S]*?(-->|$)/g, ''))) errors.push(`${file}: falta <meta name="viewport">.`);
  }

  const excused = (rule) => typeof sig.exceptions?.[rule] === 'string' && sig.exceptions[rule].trim() !== '';
  if (DEFAULT_FONTS.includes(fontName(sig.displayFont)) && !excused('displayFont')) {
    errors.push(`Fuente de título por defecto (${sig.displayFont}): elige otra o explica el motivo en exceptions.displayFont.`);
  }
  if (!excused('repeat')) {
    for (const other of history.filter((e) => norm(e.project) !== norm(sig.project))) {
      const traits = sharedTraits(sig, other);
      if (traits.length >= 3) errors.push(`Se parece demasiado a "${other.project}" (${traits.join(', ')}): cambia la dirección o explica el motivo en exceptions.repeat.`);
    }
  }
  return errors;
}

function run(root, historyPath, register = false) {
  if (/^[\s>*-]*Interfaz\**[ \t]*:[ \t*`]*no[ \t*`]*\.?[ \t]*\r?$/im.test(read(join(root, 'AGENTS.md')) ?? '')) {
    return { code: 0, lines: ['design-check: AGENTS.md dice "Interfaz: no"; no hay diseño que comprobar.'] };
  }
  let history;
  try {
    history = readHistory(historyPath);
  } catch (error) {
    return { code: 1, lines: [error.message] };
  }
  const errors = validate(root, history);
  if (errors.length) return { code: 1, lines: [...errors.map((e) => `✗ ${e}`), `design-check: ${errors.length} problema(s).`] };
  if (!register) return { code: 0, lines: ['design-check: OK'] };

  const sig = JSON.parse(read(join(root, SIGNATURE)));
  const next = [...history.filter((e) => norm(e.project) !== norm(sig.project)), sig];
  mkdirSync(dirname(historyPath), { recursive: true });
  // Escritura atómica: un corte a medias no debe perder las firmas de los demás proyectos.
  writeFileSync(`${historyPath}.tmp`, `${JSON.stringify(next, null, 2)}\n`);
  renameSync(`${historyPath}.tmp`, historyPath);
  return { code: 0, lines: [`design-check: OK; firma de "${sig.project}" registrada en ${historyPath}`] };
}

function selfTest() {
  const tmp = mkdtempSync(join(tmpdir(), 'design-check-'));
  const root = join(tmp, 'proyecto');
  const historyPath = join(tmp, 'historial', 'h.json');
  const put = (file, text) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const good = {
    project: 'uno', direction: 'taller', displayFont: 'Fraunces', bodyFont: 'Karla', accent: '#c2410c', background: '#ffffff',
    layout: 'editorial', shape: 'recto', pairs: [['#111111', '#ffffff']],
    mockups: ['inicio', 'lista', 'detalle'].map((n) => `docs/design/mockups/${n}.html`),
  };
  const html = '<!doctype html><meta name="viewport" content="width=device-width">';
  const reset = (changes = {}) => {
    rmSync(root, { recursive: true, force: true });
    rmSync(dirname(historyPath), { recursive: true, force: true });
    put('docs/design.md', 'Fraunces y Karla; acento #C2410C, fondo #ffffff.');
    put('docs/design/tokens.css', ':root{}');
    [...good.mockups, ...['a', 'b', 'c'].map((d) => `docs/design/directions/${d}.html`)].forEach((f) => put(f, html));
    put(SIGNATURE, JSON.stringify({ ...good, ...changes }));
  };
  let checks = 0;
  const passes = (label, register = false) => {
    const r = run(root, historyPath, register);
    assert.equal(r.code, 0, `${label}: ${r.lines.join(' | ')}`);
    checks++;
  };
  const fails = (label, expected, register = false) => {
    const r = run(root, historyPath, register);
    assert.equal(r.code, 1, `${label}: debía fallar`);
    assert.match(r.lines.join('\n'), expected, label);
    checks++;
  };
  const seed = (entries) => {
    mkdirSync(dirname(historyPath), { recursive: true });
    writeFileSync(historyPath, JSON.stringify(entries));
  };

  try {
    reset();
    passes('proyecto bueno');
    assert.ok(!existsSync(historyPath), 'sin --register no se escribe el historial');

    for (const field of TEXT_FIELDS) {
      reset({ [field]: '' });
      fails(`campo ${field}`, new RegExp(`falta el campo "${field}"`));
    }
    for (const file of ['docs/design.md', SIGNATURE, 'docs/design/tokens.css', 'docs/design/directions/b.html', good.mockups[1]]) {
      reset();
      rmSync(join(root, file));
      fails(`sin ${file}`, /Falta/);
    }
    reset();
    put(SIGNATURE, '{');
    fails('firma rota', /no es JSON válido/);
    reset({ accent: 'naranja' });
    fails('color no hex', /#hex/);
    for (const value of ['Fraunces', 'Karla', '#C2410C', '#ffffff']) {
      reset();
      put('docs/design.md', 'Fraunces y Karla; acento #C2410C, fondo #ffffff.'.replace(value, 'x'));
      fails(`design.md sin ${value}`, /no menciona/);
    }
    reset({ pairs: [['#999999', '#ffffff']] });
    fails('contraste bajo', /Contraste insuficiente/);
    reset({ pairs: [] });
    fails('sin pares', /"pairs" está vacía/);
    reset({ pairs: [['rojo', '#fff']] });
    fails('par inválido', /par inválido/);
    reset({ mockups: [good.mockups[0], good.mockups[0], good.mockups[1]] });
    fails('menos de 3 maquetas', /al menos 3/);
    reset();
    put(good.mockups[2], '<!doctype html>');
    fails('maqueta sin viewport', /viewport/);

    reset({ displayFont: 'Inter' });
    put('docs/design.md', 'Inter y Karla; #c2410c #ffffff');
    fails('fuente por defecto', /por defecto/);
    for (const [reason, expectPass] of [['lo exige la marca', true], ['  ', false]]) {
      reset({ displayFont: 'Inter', exceptions: { displayFont: reason } });
      put('docs/design.md', 'Inter y Karla; #c2410c #ffffff');
      if (expectPass) passes('excepción de fuente');
      else fails('excepción de fuente vacía', /por defecto/);
    }

    // Mismo tono de acento, fondo y layout: 3 rasgos aunque cambie la fuente y la forma.
    const twin = { ...good, project: 'otro', displayFont: 'Syne', shape: 'redondo', accent: '#d9480f' };
    reset();
    seed([twin]);
    fails('repite otro proyecto', /Se parece demasiado a "otro"/);
    seed([{ ...twin, layout: 'panel' }]);
    passes('2 rasgos no bastan');
    seed([good]);
    passes('no se compara consigo mismo');
    for (const [reason, expectPass] of [['familia de productos', true], ['', false]]) {
      reset({ exceptions: { repeat: reason } });
      seed([twin]);
      if (expectPass) passes('excepción de repetición');
      else fails('excepción de repetición vacía', /Se parece/);
    }

    const stranger = { project: 'lejano', displayFont: 'Syne', accent: '#1d4ed8', background: '#000000', layout: 'panel', shape: 'redondo' };
    reset();
    seed([stranger, { ...good, direction: 'vieja' }]);
    passes('registrar', true);
    assert.deepEqual(JSON.parse(readFileSync(historyPath, 'utf8')), [stranger, good], 'sustituye la firma propia y conserva las demás');
    reset({ pairs: [] });
    fails('no registra si falla', /pairs/, true);
    assert.ok(!existsSync(historyPath), 'un diseño inválido no se registra');

    for (const corrupt of ['{roto', '{}', '[null]']) {
      reset();
      mkdirSync(dirname(historyPath), { recursive: true });
      writeFileSync(historyPath, corrupt);
      fails('historial corrupto', /corrupto/, true);
      assert.equal(readFileSync(historyPath, 'utf8'), corrupt, 'el historial corrupto no se sobrescribe');
    }

    const directions = ['a', 'b', 'c'].map((d) => `docs/design/directions/${d}.html`);
    const [first] = good.mockups;
    for (const [label, mockups, expected] of [
      ['directions como maquetas', directions, /dentro de docs\/design\/mockups/],
      ['escape con ..', [...good.mockups.slice(0, 2), 'docs/design/mockups/../directions/a.html'], /dentro de docs\/design\/mockups/],
      ['la misma maqueta tres veces', [first, `./${first}`, first.replace('mockups/', 'mockups//')], /al menos 3/],
    ]) {
      reset({ mockups });
      fails(label, expected);
    }
    reset({ mockups: [...good.mockups, 'docs/design/mockups/carpeta'] });
    mkdirSync(join(root, 'docs/design/mockups/carpeta'));
    fails('carpeta como maqueta', /carpeta es una carpeta/);
    reset();
    put(first, '<!doctype html><!-- <meta name="viewport" content="x"> -->');
    fails('viewport comentado', /viewport/);

    rmSync(root, { recursive: true, force: true });
    rmSync(historyPath, { force: true });
    put('AGENTS.md', '- Interfaz: no sé todavía\n');
    fails('Interfaz: no sé todavía', /Falta/);
    put('AGENTS.md', '- Interfaz: `no`\n');
    passes('Interfaz entre backticks');
    put('AGENTS.md', '- Interfaz: [web, android, tv o no]');
    fails('placeholder de Interfaz', /Falta/);
    put('AGENTS.md', '## Stack\n- Interfaz: no\n');
    passes('Interfaz: no');
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`design-check.mjs: ${checks} comprobaciones OK`);
}

if (process.argv.includes('--self-test')) {
  selfTest();
} else {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const historyPath = process.env.ODD_DESIGN_HISTORY || join(homedir(), '.claude', 'odd-design-history.json');
  const { code, lines } = run(root, historyPath, process.argv.includes('--register'));
  (code ? console.error : console.log)(lines.join('\n'));
  process.exitCode = code;
}
