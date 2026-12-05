// Internal organs: brain, eyes, airway and lungs, heart, digestive tract, kidneys and bladder.
import { THREE } from './viewer.js';
import { V, curve1d, loft, tube, taper, blob, noise3, ellipsoidGeometry } from './organic.js';
import { SIDES, put } from './body-frame.js';

const mulberry = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function buildOrgans(om) {
  const g = new THREE.Group();
  const mat = (c, o = {}) => om(c, o);
  const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };

  // ----- head -----
  const brainMat = mat(0xe3a3ac, { roughness: 0.6 });
  const brain = blob((v) => {
    const r0 = Math.hypot(v.x, v.y, v.z) || 1;
    const n = noise3(v.x * 7 + 3, v.y * 7, v.z * 7);
    const gyri = 1 + 0.06 * ((1 - Math.abs(2 * n - 1)) - 0.5);
    const fissure = 1 - 0.14 * Math.exp(-((v.x / 0.07) ** 2)) * (v.y > 0 ? 1 : 0);
    const k = (gyri * fissure);
    v.set(v.x * 0.062 * k, v.y * 0.05 * (v.y < 0 ? 0.8 : 1) * k, v.z * 0.076 * k);
    return r0;
  }, { w: 96, h: 64 });
  at(put(g, brain, brainMat, 'Brain'), 0, 1.708, -0.006);
  const cereb = blob((v) => { const l = 1 + 0.05 * Math.sin(v.y * 34); v.set(v.x * 0.042 * l, v.y * 0.02 * l, v.z * 0.03 * l); }, { w: 48, h: 32 });
  at(put(g, cereb, mat(0xc98890), 'Cerebellum'), 0, 1.658, -0.058);
  put(g, taper([V(0, 1.665, -0.025), V(0, 1.6, -0.03), V(0, 1.548, -0.028)], [[0, 0.012], [1, 0.0075]], { radial: 12 }), mat(0xd9a0a6), 'Brain stem');
  for (const [name, s] of SIDES) {
    at(put(g, ellipsoidGeometry(0.0125, 0.0125, 0.0125), mat(0xf4f0e8, { roughness: 0.3 }), `Eye (${name})`), 0.031 * s, 1.672, 0.073);
    at(put(g, ellipsoidGeometry(0.0062, 0.0062, 0.0035), mat(0x4a7396, { roughness: 0.3 }), `Eye (${name})`), 0.031 * s, 1.672, 0.0855);
    at(put(g, ellipsoidGeometry(0.0028, 0.0028, 0.002), mat(0x05070a), `Eye (${name})`), 0.031 * s, 1.672, 0.0888);
  }
  for (const [name, s] of SIDES) at(put(g, ellipsoidGeometry(0.0085, 0.017, 0.0075), mat(0xb86a5b), `Thyroid (${name})`), 0.014 * s, 1.505, 0.027);
  put(g, ellipsoidGeometry(0.014, 0.004, 0.006), mat(0xb86a5b), 'Thyroid (isthmus)').position.set(0, 1.49, 0.034);

  // ----- airway and lungs -----
  const rings = (t) => 0.0098 * (1 + 0.09 * Math.sin(t * 150));
  put(g, loft([V(0, 1.548, 0.014), V(0, 1.46, 0.0), V(0, 1.385, -0.008)], (t) => ({ rx: rings(t), ry: rings(t) * 0.92 }), { radial: 14, steps: 120, ref: V(1, 0, 0) }), mat(0xc9d6e3, { roughness: 0.35 }), 'Trachea');
  const rand = mulberry(11);
  const bronchiMat = mat(0xb9c9da, { roughness: 0.4 });
  const branch = (p, dir, len, r, depth) => {
    const q = p.clone().addScaledVector(dir, len);
    put(g, taper([p, p.clone().lerp(q, 0.5).add(V((rand() - 0.5) * 0.004, (rand() - 0.5) * 0.004, (rand() - 0.5) * 0.004)), q], [[0, r], [1, r * 0.8]], { radial: 6, steps: 8 }), bronchiMat, 'Bronchi');
    if (depth === 0) return;
    for (const sg of [-1, 1]) {
      const d = dir.clone().add(V((rand() - 0.5) * 0.6 + sg * 0.55, -0.15 + (rand() - 0.5) * 0.4, (rand() - 0.5) * 0.7)).normalize();
      branch(q, d, len * 0.74, r * 0.72, depth - 1);
    }
  };
  for (const [, s] of SIDES) {
    const main = V(0.052 * s, 1.335, -0.012);
    put(g, taper([V(0, 1.385, -0.008), V(0.022 * s, 1.365, -0.01), main], [[0, 0.0078], [1, 0.0062]], { radial: 8, steps: 10 }), bronchiMat, 'Bronchi');
    branch(main, V(0.5 * s, -0.8, 0.0).normalize(), 0.032, 0.0055, 4);
    branch(main, V(0.7 * s, 0.15, -0.1).normalize(), 0.03, 0.005, 3);
    if (s < 0) branch(main, V(0.55 * s, -0.1, 0.5).normalize(), 0.03, 0.005, 3);
  }
  const lungMat = (c) => mat(c, { roughness: 0.62, transparent: true, opacity: 0.86 });
  for (const [name, s] of SIDES) {
    const lung = blob((v) => {
      let { x, y, z } = v;
      const top = Math.max(0, y);
      const taperK = 1 - 0.42 * top * top;
      x *= taperK; z *= taperK;
      const med = -x * s;
      if (med > 0.15) x = -s * (0.15 + (med - 0.15) * 0.5);
      if (s > 0) x += s * 0.55 * Math.exp(-((y + 0.05) ** 2) / 0.1) * Math.exp(-((z - 0.35) ** 2) / 0.3) * Math.max(0, med + 0.2);
      if (y < -0.35) y = -0.35 + (y + 0.35) * 0.82;
      const n1 = (0.55 * y - 0.84 * z) / 1.0;
      let k = 1 - 0.07 * Math.exp(-(((n1 - 0.02) / 0.08) ** 2));
      if (s < 0) k *= 1 - 0.06 * Math.exp(-(((y - 0.28) / 0.07) ** 2)) * (z > 0 ? 1 : 0);
      k *= 1 + 0.025 * (noise3(x * 6, y * 6 + 5, z * 6) - 0.5);
      v.set(x * 0.058 * k, y * 0.118 * k, z * 0.078 * k);
    }, { w: 72, h: 48 });
    at(put(g, lung, lungMat(0xe39aa4), `Lung (${name})`), 0.082 * s, 1.292, -0.004);
  }

  // ----- heart -----
  const hm = mat(0xb02a31, { roughness: 0.5 });
  const heartPart = (r, p, rot = 0) => { const m = at(put(g, ellipsoidGeometry(...r), hm, 'Heart'), ...p); m.rotation.z = rot; return m; };
  heartPart([0.037, 0.052, 0.036], [0.026, 1.262, 0.04], 0.55);
  heartPart([0.03, 0.042, 0.03], [-0.003, 1.268, 0.056], 0.2);
  heartPart([0.022, 0.022, 0.02], [0.04, 1.305, 0.012]);
  heartPart([0.02, 0.026, 0.02], [-0.022, 1.305, 0.02]);
  put(g, taper([V(0.004, 1.3, 0.04), V(0.014, 1.345, 0.04), V(0.02, 1.37, 0.02)], [[0, 0.014], [1, 0.011]], { radial: 10, steps: 10 }), hm, 'Heart');

  // ----- diaphragm -----
  const dia = (sx) => new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const [name, s] of SIDES) {
    const d = at(put(g, dia(), mat(0xd9a58a, { roughness: 0.7, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), `Diaphragm (${name})`), 0.07 * s, s < 0 ? 1.1 : 1.088, 0.0);
    d.scale.set(0.095, s < 0 ? 0.1 : 0.09, 0.105);
  }

  // ----- digestive organs -----
  const liver = blob((v) => {
    let { x, y, z } = v;
    const left = Math.max(0, x);
    y *= 1 - 0.62 * left * left;
    z *= 1 - 0.3 * left;
    if (y < 0) y *= 0.7;
    v.set(x * 0.11, y * 0.05, z * 0.075);
  }, { w: 64, h: 40 });
  put(g, liver, mat(0x883a2a, { roughness: 0.45 }), 'Liver').position.set(-0.03, 1.145, 0.016);
  at(put(g, ellipsoidGeometry(0.011, 0.02, 0.011), mat(0x6f8f3a), 'Gallbladder'), -0.062, 1.1, 0.055);
  put(g, loft([V(0.032, 1.185, -0.004), V(0.074, 1.19, -0.014), V(0.082, 1.145, 0.008), V(0.062, 1.095, 0.04), V(0.02, 1.075, 0.05), V(-0.022, 1.086, 0.04)],
    (() => { const f = curve1d([[0, 0.02], [0.2, 0.038], [0.55, 0.034], [0.85, 0.019], [1, 0.012]]); return (t) => ({ rx: f(t), ry: f(t) * 0.85 }); })(), { radial: 20, ref: V(0, 0, 1) }), mat(0xd9948a, { roughness: 0.5 }), 'Stomach');
  put(g, tube([V(0, 1.545, 0.006), V(0, 1.42, -0.032), V(0.012, 1.3, -0.047), V(0.03, 1.2, -0.012), V(0.034, 1.188, -0.004)], 0.0085), mat(0xc97b73), 'Esophagus');
  at(put(g, ellipsoidGeometry(0.018, 0.042, 0.026), mat(0x6a2f45), 'Spleen'), 0.108, 1.135, -0.052).rotation.z = 0.2;
  put(g, taper([V(-0.045, 1.068, 0.034), V(-0.005, 1.1, 0.012), V(0.05, 1.118, -0.025), V(0.088, 1.13, -0.04)], [[0, 0.012], [0.5, 0.0115], [1, 0.008]], { radial: 12 }), mat(0xe8c27a), 'Pancreas');

  // small intestine: one long tube folded into the lower abdomen
  const sp = [];
  const N = 700;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const a = 2 * Math.PI * u;
    sp.push(V(
      0.07 * Math.sin(a * 13 + 0.6 * Math.sin(a * 3)) + 0.02 * Math.sin(a * 5),
      0.996 + 0.046 * Math.sin(a * 17 + 1.2) * Math.cos(a * 2) + 0.012 * Math.sin(a * 41),
      0.044 + 0.026 * Math.sin(a * 9 + 2.1) + 0.008 * Math.sin(a * 29)));
  }
  put(g, loft(sp, (t) => ({ rx: 0.0092 * (1 + 0.1 * Math.sin(t * 600)), ry: 0.0092 }), { radial: 8, steps: 1400 }), mat(0xe58f86, { roughness: 0.5 }), 'Small intestine');
  const colon = [V(-0.082, 0.945, 0.045), V(-0.094, 0.99, 0.036), V(-0.096, 1.05, 0.03), V(-0.088, 1.085, 0.036), V(-0.05, 1.075, 0.066),
    V(0, 1.06, 0.072), V(0.05, 1.075, 0.066), V(0.092, 1.095, 0.02), V(0.098, 1.04, 0.0), V(0.096, 0.97, 0.006), V(0.07, 0.935, 0.03),
    V(0.04, 0.905, 0.04), V(0.015, 0.935, 0.025), V(0.004, 0.9, -0.02), V(0, 0.86, -0.044)];
  put(g, loft(colon, (t) => ({ rx: 0.0185 * (1 + 0.1 * Math.sin(t * 300)) * (t > 0.88 ? 0.75 : 1), ry: 0.0185 * (t > 0.88 ? 0.75 : 1) }), { radial: 14, steps: 300 }), mat(0xcf8a74, { roughness: 0.55 }), 'Large intestine (colon)');
  put(g, taper([V(-0.084, 0.932, 0.046), V(-0.07, 0.915, 0.052), V(-0.062, 0.93, 0.05)], [[0, 0.0045], [1, 0.003]], { radial: 6, steps: 8 }), mat(0xcf8a74), 'Appendix');

  // ----- urinary system -----
  for (const [name, s] of SIDES) {
    const kid = blob((v) => {
      const med = -v.x * s;
      if (med > 0.35 && Math.abs(v.y) < 0.5) v.x += s * 0.5 * (med - 0.35) * (1 - Math.abs(v.y) * 2);
      v.set(v.x * 0.024, v.y * 0.05, v.z * 0.022);
    }, { w: 40, h: 28 });
    at(put(g, kid, mat(0x92403a, { roughness: 0.45 }), `Kidney (${name})`), 0.066 * s, 1.092, -0.056);
    at(put(g, ellipsoidGeometry(0.014, 0.006, 0.01), mat(0xe0b04a), `Adrenal gland (${name})`), 0.052 * s, 1.15, -0.058);
    put(g, tube([V(0.047 * s, 1.07, -0.052), V(0.05 * s, 0.99, -0.04), V(0.04 * s, 0.92, -0.01), V(0.018 * s, 0.892, 0.022)], 0.0024), mat(0xe3d27a), `Ureter (${name})`);
  }
  at(put(g, ellipsoidGeometry(0.03, 0.026, 0.028), mat(0xe3d27a, { roughness: 0.5 }), 'Bladder'), 0, 0.893, 0.03);
  return g;
}
