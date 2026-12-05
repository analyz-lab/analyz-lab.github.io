import assert from 'node:assert/strict';
import { analyzeFront, analyzeProfile, scoreRange, tierIndex, TIERS, overallScore, overall } from '../js/metrics.js';

const S = 1000; // image is 1000x1000 px
// Image-left half of a symmetric face (px, midline x=500). Right half is mirrored.
const LEFT = {
  33: [409, 496], 133: [469, 500], 159: [439, 489], 145: [439, 511],
  70: [400, 462], 105: [440, 452], 107: [480, 470],
  129: [468, 565], 61: [452, 612],
  172: [405, 640], 58: [385, 625], 132: [372, 590], 234: [360, 520], 93: [365, 555],
  136: [420, 660], 150: [440, 668], 149: [455, 673], 148: [470, 676],
};
const MIRROR = { 33: 263, 133: 362, 159: 386, 145: 374, 70: 300, 105: 334, 107: 336, 129: 358, 61: 291,
  172: 397, 58: 288, 132: 361, 234: 454, 93: 323, 136: 365, 150: 379, 149: 378, 148: 377 };
const CENTER = { 10: [500, 350], 9: [500, 480], 168: [500, 490], 6: [500, 500], 1: [500, 555], 2: [500, 575],
  0: [500, 598], 13: [500, 610], 14: [500, 614], 17: [500, 640], 152: [500, 680], 175: [500, 672] };

function face(tweak = (pts) => pts) {
  const pts = {};
  for (const [i, p] of Object.entries(LEFT)) { pts[i] = [...p]; pts[MIRROR[i]] = [1000 - p[0], p[1]]; }
  for (const [i, p] of Object.entries(CENTER)) pts[i] = [...p];
  tweak(pts);
  return pts;
}
function toLms(pts, z = () => 0) {
  const lms = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  for (const [i, p] of Object.entries(pts)) lms[i] = { x: p[0] / S, y: p[1] / S, z: z(+i) / S };
  return lms;
}
const rotatePts = (pts, deg) => {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const out = {};
  for (const [i, [x, y]] of Object.entries(pts)) out[i] = [500 + (x - 500) * c - (y - 500) * s, 500 + (x - 500) * s + (y - 500) * c];
  return out;
};
const val = (r, id) => r.metrics.find((m) => m.id === id).value;

// 1. Known values on the symmetric face.
const base = analyzeFront(toLms(face()), S, S);
assert.ok(Math.abs(val(base, 'mw_nw') - 1.5) < 1e-9, 'mouth:nose = 96/64');
assert.ok(Math.abs(val(base, 'ic') - 62 / Math.hypot(60, 4)) < 1e-9, 'gap:eye width');
assert.ok(Math.abs(val(base, 'nw_ic') - 64 / 62) < 1e-9, 'nose width : gap');
assert.ok(Math.abs(val(base, 'tilt') - Math.atan(4 / 60) * 180 / Math.PI) < 1e-9, 'canthal tilt');
assert.ok(Math.abs(val(base, 'thirds') - 95 / 105) < 1e-9, 'thirds');
assert.ok(val(base, 'sym_mean') < 1e-9 && val(base, 'sym_chin') < 1e-9, 'symmetric face scores zero mismatch');
assert.equal(base.aspects.symmetry.score, 100);

// 2. Rotating the whole photo must not change the measurements (head-tilt invariance).
for (const deg of [-25, 12, 40]) {
  const r = analyzeFront(toLms(rotatePts(face(), deg)), S, S);
  for (const m of base.metrics) assert.ok(Math.abs(val(r, m.id) - m.value) < 1e-6, `${m.id} changed under ${deg}° roll`);
}

// 3. Moving one mouth corner and the chin must lower symmetry and raise the mismatch numbers.
const skew = analyzeFront(toLms(face((p) => { p[291] = [560, 612]; p[152] = [520, 680]; })), S, S);
assert.ok(Math.abs(val(skew, 'sym_mean') - 0.4497) < 0.001, 'skew mean ' + val(skew, 'sym_mean'));
assert.ok(Math.abs(val(skew, 'sym_chin') - (520 - 500 - 6 / 18) / 280 * 100) < 0.001);
assert.ok(skew.aspects.symmetry.score < base.aspects.symmetry.score);

// 4. Yaw: a head turned in depth is reported and warned about; a frontal one is not.
assert.equal(base.warnings.length, 0);
const turned = analyzeFront(toLms(face(), (i) => (i === 263 ? -150 : 0)), S, S);
assert.ok(turned.yaw > 15 && turned.warnings.length === 1);

// 5. scoreRange edges.
assert.equal(scoreRange(5, [2, 8], 8), 100);
assert.equal(scoreRange(8, [2, 8], 8), 85, 'the range edge scores 85');
assert.equal(scoreRange(10, [2, 8], 8), 50);
assert.equal(scoreRange(0, [0, 2], 4), 100, 'smaller-is-better ranges peak at 0');
assert.equal(scoreRange(2, [0, 2], 4), 85);
assert.equal(scoreRange(100, [2, 8], 8), 0);

// 6. Profile: same profile facing right and facing left (mirrored) must give identical numbers.
const prof = { 10: [500, 350], 9: [505, 480], 168: [507, 490], 1: [560, 555], 2: [530, 575], 0: [535, 598], 17: [525, 640],
  175: [520, 672], 152: [512, 682], 172: [420, 640], 234: [380, 520], 397: [600, 640], 454: [600, 520], 33: [470, 500], 263: [520, 500] };
const mirrored = Object.fromEntries(Object.entries(prof).map(([i, [x, y]]) => [i, [1000 - x, y]]));
const zturn = (i) => ({ 33: -60, 263: 60 }[i] || 0);
const pr = analyzeProfile(toLms(prof, zturn), S, S);
// Mirroring flips which side is "visible", so use swapped jaw landmarks for the left-facing copy.
const mirrored2 = { ...mirrored, 172: mirrored[397], 397: mirrored[172], 234: mirrored[454], 454: mirrored[234],
  33: mirrored[263], 263: mirrored[33] };
const pl = analyzeProfile(toLms(mirrored2, (i) => ({ 33: -60, 263: 60 }[i] || 0)), S, S);
for (const m of pr.metrics) assert.ok(Math.abs(val(pl, m.id) - m.value) < 1e-6, `${m.id} differs between facing left and right`);
assert.equal(pr.warnings.length, 0);
// Hand-checked: nose-to-lip angle at (530,575) between tip (560,555) and lip (535,598).
const a = [30, -20], b = [5, 23];
const expect = Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))) * 180 / Math.PI;
assert.ok(Math.abs(val(pr, 'nasolab') - expect) < 1);   // tolerance covers the axis tilt, angle itself is rotation-invariant
const frontalAsProfile = analyzeProfile(toLms(face()), S, S);
assert.equal(frontalAsProfile.warnings.length, 1);

console.log('metrics tests passed');

// Ranking ladder boundaries (0-100 here is the 0-10 scale times ten).
const tier = (v) => TIERS[tierIndex(v)].key;
assert.equal(tier(0), 'sub3'); assert.equal(tier(29), 'sub3'); assert.equal(tier(30), 'sub5'); assert.equal(tier(39), 'sub5');
assert.equal(tier(40), 'ltn'); assert.equal(tier(44), 'ltn'); assert.equal(tier(45), 'mtn'); assert.equal(tier(54), 'mtn');
assert.equal(tier(55), 'htn'); assert.equal(tier(69), 'htn'); assert.equal(tier(70), 'chadlite'); assert.equal(tier(74), 'chadlite');
assert.equal(tier(75), 'chad'); assert.equal(tier(80), 'chad'); assert.equal(tier(81), 'adamlite'); assert.equal(tier(90), 'adamlite');
assert.equal(tier(100), 'adamlite', 'True Adam can never be reached, even with a perfect score');
assert.equal(TIERS.at(-1).key, 'trueadam');

// Overall score: harsh power curve.
const flat = (v) => ({ symmetry: v, proportions: v, eyes: v, brows: v, nose: v, mouth: v, jaw: v, profile: v });
assert.equal(overallScore(flat(75)), 49);
assert.equal(overallScore(flat(90)), 77);
assert.equal(overallScore(flat(100)), 100);
// A weak jaw or eye area caps the result; other weak areas do not.
assert.equal(overallScore({ ...flat(95), jaw: 30 }), 54, 'a ruined jaw keeps the result at MTN');
assert.equal(overallScore({ ...flat(95), eyes: 50 }), 69, 'weak eyes keep the result below Chadlite');
assert.equal(overallScore({ ...flat(95), jaw: 65 }), 74, 'a mediocre jaw keeps the result below Chad');
assert.equal(overallScore({ ...flat(98), jaw: 75 }), 80, 'a decent jaw still blocks Adamlite');
assert.equal(overallScore({ ...flat(95), nose: 20 }), overallScore({ ...flat(95), nose: 20 }));
assert.ok(overallScore({ ...flat(95), nose: 20 }) > 54, 'a weak nose is not a gate');
assert.equal(overall({ ...flat(95), jaw: 30 }).limitedBy, 'jaw');
assert.equal(overall(flat(60)).limitedBy, null);
console.log('ranking tests passed');
