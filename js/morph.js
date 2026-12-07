// "What if this measurement were perfect": moves the landmarks until the chosen measurements sit at the centre of
// their reference ranges, with as little movement as possible, then warps the photo to follow the moved landmarks.
// This is a geometric illustration of the numbers, not a prediction of how a real face would look after any treatment.
import { analyzeFront, analyzeProfile } from './metrics.js';

const STEPS = 260, LEARN = 0.004;   // optimiser steps and Adam step size (in face widths)
const KEEP = 0.2, SMOOTH = 0.03;     // weights of "move little" and "neighbours move together"
const target = ([lo, hi]) => (lo === 0 ? 0 : (lo + hi) / 2);

const toLms = (X, base, w, h) => base.map((p, i) => ({ x: X[2 * i] / w, y: X[2 * i + 1] / h, z: p.z }));

// Points that never move: a ring well outside the face and the image border, so only the face changes.
function anchors(A, w, h) {
  const cx = A.reduce((s, p) => s + p[0], 0) / A.length, cy = A.reduce((s, p) => s + p[1], 0) / A.length;
  const out = [];
  for (let k = 0; k < 32; k++) {
    const ang = (k / 32) * Math.PI * 2;
    const far = Math.max(...A.map((p) => Math.abs((p[0] - cx) * Math.cos(ang) + (p[1] - cy) * Math.sin(ang))));
    out.push([cx + Math.cos(ang) * far * 1.35, cy + Math.sin(ang) * far * 1.35]);
  }
  for (let k = 0; k <= 8; k++) out.push([(w * k) / 8, 0], [(w * k) / 8, h], [0, (h * k) / 8], [w, (h * k) / 8]);
  return out;
}

// New landmarks (same shape as `lms`) for which the metrics listed in `ids` are perfect. The cost has three parts:
// each chosen measurement away from the centre of its range, every landmark moving, and neighbouring landmarks moving
// differently (relative to how close they are), so features bend smoothly instead of tearing apart.
// Runs in slices so the page stays responsive; `onProgress` gets 0..1.
export async function idealLandmarks(lms, w, h, kind, ids, onProgress = () => {}) {
  const analyze = kind === 'front' ? analyzeFront : analyzeProfile;
  const wanted = new Set(ids);
  const n = lms.length;
  const X0 = Float64Array.from(lms.flatMap((p) => [p.x * w, p.y * h]));
  const values = (X) => analyze(toLms(X, lms, w, h), w, h).metrics.filter((m) => wanted.has(m.id));
  const base = values(X0);
  if (base.length !== wanted.size) throw new Error('unknown measurement');
  const faceW = Math.hypot(X0[2 * 234] - X0[2 * 454], X0[2 * 234 + 1] - X0[2 * 454 + 1]);

  // Only coordinates that change one of the chosen measurements need the (slow) numerical gradient.
  const free = [];
  const probe = Float64Array.from(X0);
  for (let c = 0; c < X0.length; c++) {
    probe[c] += faceW * 0.002;
    if (values(probe).some((m, k) => m.value !== base[k].value)) free.push(c);
    probe[c] = X0[c];
  }

  // Mesh edges between landmarks, and to the fixed anchors (index >= n).
  const A = [];
  for (let i = 0; i < n; i++) A.push([X0[2 * i], X0[2 * i + 1]]);
  const pts = [...A, ...anchors(A, w, h)];
  const edges = new Map();
  for (const tri of triangulate(pts)) for (const [i, j] of [[tri[0], tri[1]], [tri[1], tri[2]], [tri[2], tri[0]]]) {
    if (i >= n && j >= n) continue;
    const key = i < j ? `${i},${j}` : `${j},${i}`;
    if (!edges.has(key)) edges.set(key, [i, j, Math.max(1, (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2)]);
  }
  const edgeList = [...edges.values()];

  const X = Float64Array.from(X0);
  const disp = (i, axis) => (i < n ? X[2 * i + axis] - X0[2 * i + axis] : 0);
  const metricCost = () => values(X).reduce((e, m) => e + ((m.value - target(m.range)) / m.tol) ** 2, 0);

  // Adam over all coordinates: numerical gradient for the measurements, exact gradient for the other two parts.
  const N = X.length;
  const mom = new Float64Array(N), vel = new Float64Array(N), g = new Float64Array(N);
  const h0 = faceW * 1e-4;
  for (let step = 1; step <= STEPS; step++) {
    g.fill(0);
    const e0 = metricCost();
    for (const c of free) { X[c] += h0; g[c] = (metricCost() - e0) / (h0 / faceW); X[c] -= h0; }
    for (let c = 0; c < N; c++) g[c] += 2 * KEEP * (X[c] - X0[c]) / faceW;
    for (const [i, j, len2] of edgeList) for (const axis of [0, 1]) {
      const diff = 2 * SMOOTH * (disp(i, axis) - disp(j, axis)) * faceW / len2;
      if (i < n) g[2 * i + axis] += diff;
      if (j < n) g[2 * j + axis] -= diff;
    }
    for (let c = 0; c < N; c++) {
      mom[c] = 0.9 * mom[c] + 0.1 * g[c];
      vel[c] = 0.999 * vel[c] + 0.001 * g[c] * g[c];
      const mh = mom[c] / (1 - 0.9 ** step), vh = vel[c] / (1 - 0.999 ** step);
      X[c] -= LEARN * (1.05 - step / STEPS) * faceW * mh / (Math.sqrt(vh) + 1e-8); // step size shrinks so the result settles
    }
    if (step % 20 === 0) { onProgress(step / STEPS); await new Promise((r) => setTimeout(r)); }
  }
  onProgress(1);
  return toLms(X, lms, w, h);
}

// Bowyer-Watson Delaunay triangulation. Returns index triples into `pts` ([x, y] pairs).
export function triangulate(pts) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys), d = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY) * 10;
  const P = [...pts, [minX - d, minY - d], [minX + 2 * d, minY - d], [minX - d, minY + 2 * d]];
  const n = pts.length;
  const circum = (a, b, c) => {
    const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c];
    const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / D;
    const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / D;
    return { a, b, c, x: ux, y: uy, r2: (ax - ux) ** 2 + (ay - uy) ** 2 };
  };
  let tris = [circum(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const [px, py] = P[i];
    const bad = [], keep = [];
    for (const tr of tris) ((px - tr.x) ** 2 + (py - tr.y) ** 2 < tr.r2 ? bad : keep).push(tr);
    const edges = new Map();
    for (const tr of bad) for (const [u, v] of [[tr.a, tr.b], [tr.b, tr.c], [tr.c, tr.a]]) {
      const key = u < v ? `${u},${v}` : `${v},${u}`;
      edges.set(key, edges.has(key) ? null : [u, v]);
    }
    for (const e of edges.values()) if (e) keep.push(circum(e[0], e[1], i));
    tris = keep;
  }
  return tris.filter((tr) => tr.a < n && tr.b < n && tr.c < n).map((tr) => [tr.a, tr.b, tr.c]);
}

// Affine transform [a, b, c, d, e, f] (canvas setTransform order) that maps triangle s onto triangle t.
function affine(s, t) {
  const [[x0, y0], [x1, y1], [x2, y2]] = s, [[u0, v0], [u1, v1], [u2, v2]] = t;
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / det;
  const c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / det;
  const b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / det;
  const d = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / det;
  return [a, b, c, d, u0 - a * x0 - c * y0, v0 - b * x0 - d * y0];
}

// The photo warped so that landmarks `from` land on `to` (both normalized landmark lists). The image border and a
// ring around the face stay where they are, so only the face changes.
export function warpPhoto(source, from, to) {
  const w = source.width, h = source.height;
  const A = from.map((p) => [p.x * w, p.y * h]), B = to.map((p) => [p.x * w, p.y * h]);
  const fixed = anchors(A, w, h);
  const src = [...A, ...fixed], dst = [...B, ...fixed];

  const out = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = out.getContext('2d');
  ctx.drawImage(source, 0, 0);
  for (const [i, j, k] of triangulate(src)) {
    const moved = [i, j, k].some((n) => Math.abs(src[n][0] - dst[n][0]) + Math.abs(src[n][1] - dst[n][1]) > 0.05);
    if (!moved) continue;
    const t = [dst[i], dst[j], dst[k]];
    const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, my = (t[0][1] + t[1][1] + t[2][1]) / 3;
    const grow = (p) => { const dx = p[0] - mx, dy = p[1] - my, L = Math.hypot(dx, dy) || 1; return [p[0] + (dx / L) * 0.8, p[1] + (dy / L) * 0.8]; };
    ctx.save();
    ctx.beginPath();
    t.map(grow).forEach((p, n) => (n ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.closePath();
    ctx.clip();
    ctx.setTransform(...affine([src[i], src[j], src[k]], t));
    ctx.drawImage(source, 0, 0);
    ctx.restore();
  }
  return out;
}
