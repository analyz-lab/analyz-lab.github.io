import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Minimal browser stand-ins so the modules can load in Node.
const els = [];
globalThis.document = { documentElement: {}, title: '', querySelectorAll: () => els, dispatchEvent() {} };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const i18n = await import('../js/i18n.js');
const { _tables, t, setLang, metricText, unitText, partLabel, formatNumber, errorText } = i18n;
const { analyzeFront, analyzeProfile, ASPECTS } = await import('../js/metrics.js');
const { AppError } = await import('../js/errors.js');
const { buildBody } = await import('../js/anatomy.js');
const { TEXT, METRICS_DE, PARTS_DE, UNIT_KEYS } = _tables;

// 1. English and German have exactly the same keys and the same {placeholders}.
const en = Object.keys(TEXT.en).sort(), de = Object.keys(TEXT.de).sort();
assert.deepEqual(en, de, 'English and German keys differ');
const params = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
for (const k of en) assert.equal(params(TEXT.en[k]), params(TEXT.de[k]), `placeholders differ for ${k}`);
// 2. Long German texts must not be left identical to the English ones.
for (const k of en) if (TEXT.en[k].length > 25) assert.notEqual(TEXT.en[k], TEXT.de[k], `${k} looks untranslated`);

// 3. Every key used in the code and in index.html exists.
const used = new Set();
for (const f of fs.readdirSync(path.join(root, 'js'))) {
  for (const m of read(`js/${f}`).matchAll(/\bt\('([a-z0-9._]+)'/g)) used.add(m[1]);
  for (const m of read(`js/${f}`).matchAll(/\bt\(([a-z.]+\s*\?\s*)?'([a-z0-9._]+)'\s*:\s*'([a-z0-9._]+)'/g)) { used.add(m[2]); used.add(m[3]); }
  for (const m of read(`js/${f}`).matchAll(/\? '((?:card|save|need)\.[a-z.]+)' : '((?:card|save|need)\.[a-z.]+)'/g)) { used.add(m[1]); used.add(m[2]); }
}
for (const m of read('index.html').matchAll(/data-i18n(?:-ph)?="([^"]+)"/g)) used.add(m[1]);
for (const k of used) assert.ok(TEXT.en[k] !== undefined, `key used but not defined: ${k}`);
assert.ok(used.size > 60, `scanned only ${used.size} keys`);

// 4. Every error code thrown anywhere has text; every aspect has a tab label.
const codes = new Set();
for (const f of fs.readdirSync(path.join(root, 'js'))) for (const m of read(`js/${f}`).matchAll(/new AppError\('(\w+)'/g)) codes.add(m[1]);
for (const c of codes) assert.ok(TEXT.en[`err.${c}`] && TEXT.de[`err.${c}`], `no text for error ${c}`);
for (const a of Object.keys(ASPECTS)) assert.ok(TEXT.de[`a.${a}`], `no tab label for ${a}`);

// 5. Every measurement the analyzers can produce has German text, a known unit, and warnings have text.
const S = 1000;
const pts = { 33: [409, 496], 133: [469, 500], 263: [591, 496], 362: [531, 500], 168: [500, 490], 10: [500, 350], 152: [500, 680] };
const lms = Array.from({ length: 478 }, (_, i) => { const p = pts[i] || [400 + (i % 13) * 15, 400 + (i % 17) * 15]; return { x: p[0] / S, y: p[1] / S, z: 0 }; });
const ids = new Set();
const front = analyzeFront(lms, S, S), prof = analyzeProfile(lms, S, S);
for (const r of [front, prof]) {
  for (const m of r.metrics) { ids.add(m.id); assert.ok(m.label && m.note, `${m.id} lacks English text`); assert.ok(METRICS_DE[m.id], `no German text for ${m.id}`); unitText(m.unit); }
  for (const w of r.warnings) assert.ok(TEXT.en[w.key] && TEXT.de[w.key]);
}
assert.ok(ids.size >= 35, `only ${ids.size} metrics found`);
assert.deepEqual([...ids].sort(), Object.keys(METRICS_DE).sort(), 'German metric table has entries for metrics that do not exist, or misses some');
for (const u of Object.keys(UNIT_KEYS)) assert.ok(TEXT.de[UNIT_KEYS[u]]);

// 6. Every 3D body part name can be shown in German.
const names = new Set();
buildBody().body.traverse((o) => { if (o.userData?.name) names.add(o.userData.name); });
assert.ok(names.size > 70, `only ${names.size} part names`);
setLang('de');
for (const n of names) assert.ok(partLabel(n) && !partLabel(n).includes('SIDE'), `bad German name for ${n}`);
assert.equal(partLabel('Biceps (right)'), 'Bizeps (rechts)');
assert.equal(partLabel('Gastrocnemius (calf, left)'), 'Zwillingswadenmuskel (Wade, links)');
assert.equal(partLabel('Heart'), 'Herz');
setLang('en');
assert.equal(partLabel('Biceps (right)'), 'Biceps (right)');
assert.throws(() => { setLang('de'); partLabel('Invented muscle'); }, /Missing de text/);

// 7. Behaviour of the helpers.
setLang('de');
assert.equal(formatNumber(1.5, 2), '1,50');
assert.equal(metricText({ id: 'ic', label: 'x', note: 'y' }).label, 'Augenabstand : Augenbreite');
assert.equal(unitText('ratio'), '');
assert.equal(errorText(new AppError('pass_short', { min: 12 })), 'Die Passphrase muss mindestens 12 Zeichen lang sein');
assert.equal(errorText(new Error('boom')), 'Etwas ist schiefgelaufen: boom');
setLang('en');
assert.equal(formatNumber(1.5, 2), '1.50');
assert.throws(() => t('no.such.key'), /Missing en text/);
assert.throws(() => t('warn.turned'), /Missing parameter deg/);
assert.throws(() => setLang('fr'), /Unsupported language/);

console.log(`i18n tests passed (${en.length} texts, ${ids.size} measurements, ${names.size} body part names, ${used.size} keys used in code)`);
