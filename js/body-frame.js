// Shared body frame: joint positions, spine curve, rib paths and the skin surface.
// Units are metres, y up, the body faces +z, the subject's right side is -x.
import { THREE } from './viewer.js';
import { V, curve1d, loft, blob } from './organic.js';
import { sculptTorso, buildHead } from './body-sculpt.js';

export const SIDES = [['right', -1], ['left', 1]];

export const J = (s) => ({
  shoulder: V(0.185 * s, 1.415, -0.005), elbow: V(0.258 * s, 1.135, -0.012), wrist: V(0.297 * s, 0.88, 0.028),
  fingertip: V(0.312 * s, 0.695, 0.05), hip: V(0.088 * s, 0.905, 0), knee: V(0.09 * s, 0.5, 0.012),
  ankle: V(0.086 * s, 0.085, -0.005), toe: V(0.09 * s, 0.02, 0.2),
});

// z of the vertebral bodies at height y (neck curve, chest curve, lower-back curve).
export const spineZ = curve1d([[0.85, -0.055], [1.0, -0.045], [1.1, -0.06], [1.25, -0.078], [1.38, -0.07], [1.46, -0.05], [1.55, -0.03]]);

export function put(group, geometry, material, name, extra = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData = { name, ...extra };
  group.add(mesh);
  return mesh;
}

// ---------- ribs ----------
const RIB_W = [0.07, 0.09, 0.11, 0.125, 0.14, 0.152, 0.16, 0.165, 0.165, 0.158, 0.145, 0.125];
const RIB_D = [0.04, 0.052, 0.066, 0.078, 0.088, 0.092, 0.095, 0.095, 0.092, 0.088, 0.078, 0.065];
export const ribY = (k) => 1.425 - k * 0.0265; // height of the vertebra rib k+1 hangs from
export const sternumZ = curve1d([[1.19, 0.088], [1.3, 0.098], [1.45, 0.062]]);
export const sternumYAtRib = (k) => 1.43 - k * 0.035; // costal cartilage attachment heights (ribs 1-7)

// Bony part of rib k (0-based) on side s, from the spine round the side to the front.
export function ribPoints(k, s) {
  const y0 = ribY(k), w = RIB_W[k], d = RIB_D[k], zc = spineZ(y0) + d * 0.985;
  const drop = 0.035 + k * 0.0075;
  const pts = [];
  const a0 = Math.PI - 0.17, a1 = k < 10 ? 0.5 : 1.2;
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, a = a0 + (a1 - a0) * u;
    pts.push(V(s * w * Math.sin(a), y0 - drop * Math.pow(u, 1.35), zc + d * Math.cos(a)));
  }
  return pts;
}

// ---------- skin ----------
const torsoRx = curve1d([[0.76, 0.05], [0.8, 0.1], [0.85, 0.148], [0.9, 0.172], [1.0, 0.162], [1.08, 0.147], [1.18, 0.156], [1.28, 0.178], [1.38, 0.19], [1.44, 0.178], [1.47, 0.13], [1.5, 0.082], [1.53, 0.058], [1.56, 0.05]]);
const torsoRz = curve1d([[0.76, 0.04], [0.8, 0.07], [0.85, 0.096], [0.9, 0.106], [1.0, 0.1], [1.08, 0.092], [1.18, 0.098], [1.28, 0.122], [1.38, 0.116], [1.44, 0.09], [1.49, 0.064], [1.56, 0.056]]);
const torsoCz = curve1d([[0.76, -0.01], [0.85, -0.004], [1.2, 0.0], [1.4, 0.004], [1.56, 0.012]]);

// Centre lines and radii of the arm and leg skin, shared with the nerve and vessel paths.
export const armPath = (s) => [V(0.168 * s, 1.43, 0), V(0.21 * s, 1.3, -0.006), J(s).elbow, V(0.277 * s, 1.0, 0.01), J(s).wrist];
export const armR = curve1d([[0, 0.06], [0.12, 0.076], [0.4, 0.058], [0.52, 0.047], [0.68, 0.04], [0.85, 0.032], [1, 0.026]]);
export const legPath = (s) => [V(0.092 * s, 0.94, 0), V(0.094 * s, 0.72, 0.012), J(s).knee, V(0.088 * s, 0.3, -0.006), J(s).ankle];
export const legR = curve1d([[0, 0.1], [0.18, 0.108], [0.46, 0.072], [0.52, 0.06], [0.63, 0.068], [0.8, 0.044], [1, 0.032]]);

export function buildSkin(mat) {
  const g = new THREE.Group();
  const y0 = 0.76, y1 = 1.53;
  const pts = [];
  for (let i = 0; i <= 8; i++) { const y = y0 + ((y1 - y0) * i) / 8; pts.push(V(0, y, torsoCz(y))); }
  const torsoSection = (t) => { const y = y0 + t * (y1 - y0); return { rx: torsoRx(y), ry: torsoRz(y) }; };
  const torso = put(g, loft(pts, torsoSection, { radial: 112, steps: 240, ref: V(1, 0, 0) }), mat, 'Torso');
  sculptTorso(torso.geometry);

  // black shorts: a band round the hips and two short legs (shown in the realistic view only)
  const cloth = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.85 });
  const sy0 = 0.79, sy1 = 0.985, spts = [];
  for (let i = 0; i <= 4; i++) { const y = sy0 + ((sy1 - sy0) * i) / 4; spts.push(V(0, y, torsoCz(y))); }
  put(g, loft(spts, (t) => { const y = sy0 + t * (sy1 - sy0); return { rx: torsoRx(y) + 0.006, ry: torsoRz(y) + 0.008 }; }, { radial: 56, steps: 30, ref: V(1, 0, 0) }), cloth, 'Shorts', { realOnly: true, keepMaterial: true });
  for (const [, s] of SIDES) put(g, loft([V(0.092 * s, 0.95, 0), V(0.093 * s, 0.85, 0.008), V(0.094 * s, 0.745, 0.012)], (t) => ({ rx: 0.121 + 0.002 * t, ry: 0.118 + 0.002 * t }), { radial: 28, steps: 16, ref: V(1, 0, 0) }), cloth, 'Shorts', { realOnly: true, keepMaterial: true });

  buildHead(mat, put, g);

  for (const [name, s] of SIDES) {
    const j = J(s);
    const arm = armPath(s), ar = armR;
    put(g, loft(arm, (t) => ({ rx: ar(t), ry: ar(t) * 0.93 }), { radial: 24, ref: V(1, 0, 0) }), mat, `Arm (${name})`);
    put(g, blob((v) => v.set(v.x * 0.082, v.y * 0.078, v.z * 0.074)), mat, `Arm (${name})`).position.set(0.185 * s, 1.41, 0);
    const hand = new THREE.Group();
    const palm = [V(0.297 * s, 0.88, 0.028), V(0.303 * s, 0.79, 0.04)];
    put(hand, loft(palm, (t) => ({ rx: 0.0125 - t * 0.002, ry: 0.025 }), { radial: 14, ref: V(1, 0, 0) }), mat, `Hand (${name})`);
    [[0.021, 0.075, 0.085], [0.007, 0.082, 0.095], [-0.007, 0.079, 0.088], [-0.02, 0.07, 0.07]].forEach(([dz, l1, l2]) => {
      const f = [V(0.303 * s, 0.79, 0.04 + dz), V(0.307 * s, 0.79 - l1 * 0.55, 0.043 + dz), V(0.31 * s, 0.79 - l1 - l2 * 0.4, 0.047 + dz)];
      put(hand, loft(f, (t) => ({ rx: 0.0078 - t * 0.0018, ry: 0.0078 - t * 0.0018 }), { radial: 8, steps: 12 }), mat, `Hand (${name})`);
    });
    put(hand, loft([V(0.292 * s, 0.84, 0.05), V(0.285 * s, 0.795, 0.074), V(0.288 * s, 0.76, 0.088)], (t) => ({ rx: 0.009 - t * 0.0025, ry: 0.009 - t * 0.0025 }), { radial: 8, steps: 12 }), mat, `Hand (${name})`);
    g.add(hand);

    const leg = legPath(s), lr = legR;
    put(g, loft(leg, (t) => ({ rx: lr(t), ry: lr(t) * 0.97 }), { radial: 24, ref: V(1, 0, 0) }), mat, `Leg (${name})`);
    const foot = [V(0.086 * s, 0.07, -0.045), V(0.088 * s, 0.045, 0.03), V(0.09 * s, 0.028, 0.11), V(0.092 * s, 0.018, 0.2)];
    const fx = curve1d([[0, 0.032], [0.4, 0.04], [0.8, 0.046], [1, 0.03]]);
    const fy = curve1d([[0, 0.04], [0.4, 0.026], [0.8, 0.016], [1, 0.01]]);
    put(g, loft(foot, (t) => ({ rx: fx(t), ry: fy(t) }), { radial: 16, ref: V(1, 0, 0) }), mat, `Foot (${name})`);
  }

  // neck is part of the torso loft above; give it its own hover name by overlaying a thin cylinder.
  put(g, loft([V(0, 1.47, 0.01), V(0, 1.6, 0.0)], (t) => ({ rx: 0.054 + 0.018 * (1 - t) ** 3, ry: 0.056 + 0.012 * (1 - t) ** 3 }), { radial: 28, ref: V(1, 0, 0) }), mat, 'Neck');
  for (const [, s] of SIDES) { const trap = put(g, blob((v) => v.set(v.x * 0.105, v.y * 0.034, v.z * 0.07)), mat, 'Neck'); trap.position.set(0.1 * s, 1.488, -0.012); trap.rotation.z = -0.28 * s; }
  return g;
}
