// Geometry helpers for organic shapes: lofts along a path (limbs, muscles, bones, vessels, nerves)
// and deformed spheres (organs). Everything is plain three.js geometry, no external models.
import { THREE } from './viewer.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Smooth 1-D interpolation through [t, value] knots (cubic Hermite with finite-difference tangents).
export function curve1d(knots) {
  const n = knots.length;
  return (t) => {
    if (t <= knots[0][0]) return knots[0][1];
    if (t >= knots[n - 1][0]) return knots[n - 1][1];
    let i = 0;
    while (knots[i + 1][0] < t) i++;
    const [t0, v0] = knots[i], [t1, v1] = knots[i + 1];
    const m0 = i > 0 ? (v1 - knots[i - 1][1]) / (t1 - knots[i - 1][0]) : (v1 - v0) / (t1 - t0);
    const m1 = i + 2 < n ? (knots[i + 2][1] - v0) / (knots[i + 2][0] - t0) : (v1 - v0) / (t1 - t0);
    const h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * h * m1;
  };
}

function hash3(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// Smooth value noise in [0, 1].
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const sm = (t) => t * t * (3 - 2 * t);
  const u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(
    L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

// Sweeps an elliptical cross-section along a smooth path through `points`.
// section(t) -> { rx, ry } for t in 0..1. rx lies along `ref` (projected perpendicular to the path).
export function loft(points, section, { radial = 16, steps, ref = V(0, 0, 1) } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const count = steps ?? Math.max(10, Math.min(260, Math.ceil(curve.getLength() / 0.012)));
  const rings = count + 1;
  const pos = new Float32Array((rings * radial + 2) * 3);
  const uv = new Float32Array((rings * radial + 2) * 2);
  let n = ref.clone();
  let first = null, last = null;
  for (let i = 0; i < rings; i++) {
    const t = i / count;
    const c = curve.getPointAt(t);
    const T = curve.getTangentAt(t).normalize();
    n.addScaledVector(T, -n.dot(T));
    if (n.lengthSq() < 1e-8) n.set(T.y, -T.x, 0);
    n.normalize();
    const b = new THREE.Vector3().crossVectors(T, n);
    const { rx, ry } = section(t);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2, ca = Math.cos(a) * rx, sa = Math.sin(a) * ry, k = (i * radial + j) * 3;
      pos[k] = c.x + n.x * ca + b.x * sa;
      pos[k + 1] = c.y + n.y * ca + b.y * sa;
      pos[k + 2] = c.z + n.z * ca + b.z * sa;
      uv[(i * radial + j) * 2] = j / radial;
      uv[(i * radial + j) * 2 + 1] = t;
    }
    if (i === 0) first = c; if (i === count) last = c;
  }
  const ci = rings * radial;
  pos.set([first.x, first.y, first.z, last.x, last.y, last.z], ci * 3);
  const idx = [];
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + ((j + 1) % radial), c = (i + 1) * radial + j, d = (i + 1) * radial + ((j + 1) % radial);
      idx.push(a, b, c, b, d, c);
    }
  }
  for (let j = 0; j < radial; j++) {
    idx.push(ci, j + 1 === radial ? 0 : j + 1, j);
    const e = (rings - 1) * radial;
    idx.push(ci + 1, e + j, e + ((j + 1) % radial));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Round tube of constant radius (nerves, vessels, thin bones).
export const tube = (points, r, opts = {}) => loft(points, () => ({ rx: r, ry: r }), { radial: 8, ...opts });

// Tube whose radius follows a table [[t, r], ...].
export const taper = (points, knots, opts = {}) => {
  const f = curve1d(knots);
  return loft(points, (t) => { const r = f(t); return { rx: r, ry: r }; }, { radial: 12, ...opts });
};

// A unit sphere pushed around by deform(v); the seam and poles keep smooth normals.
export function blob(deform, { w = 56, h = 36 } = {}) {
  const g = new THREE.SphereGeometry(1, w, h);
  const p = g.attributes.position;
  const keys = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    keys.push(`${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`);
    deform(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal, groups = new Map();
  keys.forEach((k, i) => { if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); });
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    const s = new THREE.Vector3();
    ids.forEach((i) => s.add(v.fromBufferAttribute(n, i)));
    s.normalize();
    ids.forEach((i) => n.setXYZ(i, s.x, s.y, s.z));
  }
  return g;
}

// Plain ellipsoid with the same smooth-normal handling.
export const ellipsoidGeometry = (rx, ry, rz) => blob((v) => v.set(v.x * rx, v.y * ry, v.z * rz));
