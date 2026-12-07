import assert from 'node:assert/strict';
import { analyzeFront } from '../js/metrics.js';
import { idealLandmarks, triangulate } from '../js/morph.js';

const S = 1000;
const LEFT = {
  33: [409, 496], 133: [469, 500], 159: [439, 489], 145: [439, 511], 70: [400, 462], 105: [440, 452], 107: [480, 470],
  129: [455, 565], 61: [452, 612], 172: [405, 640], 58: [385, 625], 132: [372, 590], 234: [360, 520], 93: [365, 555],
  136: [420, 660], 150: [440, 668], 149: [455, 673], 148: [470, 676],
};
const MIRROR = { 33: 263, 133: 362, 159: 386, 145: 374, 70: 300, 105: 334, 107: 336, 129: 358, 61: 291,
  172: 397, 58: 288, 132: 361, 234: 454, 93: 323, 136: 365, 150: 379, 149: 378, 148: 377 };
const CENTER = { 10: [500, 350], 9: [500, 480], 168: [500, 490], 6: [500, 500], 1: [500, 555], 2: [500, 575],
  0: [500, 598], 13: [500, 610], 14: [500, 614], 17: [500, 640], 152: [500, 680], 175: [500, 672] };
const lms = Array.from({ length: 478 }, (_, i) => ({ x: 0.3 + (i % 20) * 0.02, y: 0.3 + Math.floor(i / 20) * 0.017, z: 0 }));
for (const [i, p] of Object.entries(LEFT)) { lms[i] = { x: p[0] / S, y: p[1] / S, z: 0 }; lms[MIRROR[i]] = { x: (S - p[0]) / S, y: p[1] / S, z: 0 }; }
for (const [i, p] of Object.entries(CENTER)) lms[i] = { x: p[0] / S, y: p[1] / S, z: 0 };

const score = (L, id) => analyzeFront(L, S, S).metrics.find((m) => m.id === id).score;
const before = score(lms, 'nw_face');
assert.ok(before < 80, `the wide nose starts below 80 (${before})`);
let t0 = performance.now();
const fixed = await idealLandmarks(lms, S, S, 'front', ['nw_face']);
console.log('one measurement:', Math.round(performance.now() - t0), 'ms');
assert.ok(score(fixed, 'nw_face') >= 97, `nose width becomes ideal (${score(fixed, 'nw_face')})`);
assert.equal(fixed.length, lms.length, 'same number of landmarks');

t0 = performance.now();
const all = analyzeFront(lms, S, S).metrics.map((m) => m.id);
const perfect = await idealLandmarks(lms, S, S, 'front', all);
console.log('all measurements:', Math.round(performance.now() - t0), 'ms');
const r = analyzeFront(perfect, S, S);
const mean = r.metrics.reduce((s, m) => s + m.score, 0) / r.metrics.length;
console.log('mean score after "perfect":', mean.toFixed(1), 'lowest:', Math.min(...r.metrics.map((m) => m.score)));
assert.ok(mean >= 90, 'making everything perfect lifts the mean to 90 or more');

const tri = triangulate([[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]);
assert.equal(tri.length, 4, 'a square with a centre point gives four triangles');
console.log('morph tests passed');
