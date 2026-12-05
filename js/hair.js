// Flowing hair: many thin ribbon strands, each a chain of particles pinned to the scalp.
// The chains are simulated in world space, so when the head is turned the hair swings and settles.
import { THREE } from './viewer.js';

const SEGS = 9;
const GRAVITY = 28;     // head units per second squared (a head is about one unit wide)
const DAMPING = 0.955;  // fraction of velocity kept per step
const STEP = 1 / 60;

// roots: [{ p: Vector3 (head space), n: outward normal (head space), len, shade }]
// toWorld: () => Matrix4 of the head space; collide(v): pushes a head-space point out of the head, neck and shoulders
export function createHair({ roots, color, toWorld, collide }) {
  const count = roots.length, per = SEGS + 1;
  const pos = new Float32Array(count * per * 3), prev = new Float32Array(count * per * 3);
  const seg = roots.map((r) => r.len / SEGS);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const inv = new THREE.Matrix4();

  // initial pose: out of the scalp, then hanging down; the warm-up below lets it drape over the head
  const M0 = toWorld();
  roots.forEach((r, s) => {
    const dir = r.n.clone().multiplyScalar(0.6).add(new THREE.Vector3(0, -0.8, 0)).normalize();
    for (let k = 0; k < per; k++) {
      tmp.copy(r.p).addScaledVector(dir, seg[s] * k).applyMatrix4(M0);
      pos.set([tmp.x, tmp.y, tmp.z], (s * per + k) * 3);
    }
  });
  prev.set(pos);

  const geometry = new THREE.BufferGeometry();
  const vPos = new Float32Array(count * per * 2 * 3), vCol = new Float32Array(count * per * 2 * 3);
  const index = [];
  for (let s = 0; s < count; s++) {
    for (let k = 0; k < SEGS; k++) {
      const a = (s * per + k) * 2, b = a + 2;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
    for (let k = 0; k < per; k++) {
      const shade = roots[s].shade * (0.5 + 0.5 * (k / SEGS));
      vCol.set([color.r * shade, color.g * shade, color.b * shade, color.r * shade, color.g * shade, color.b * shade], (s * per + k) * 6);
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute('position', new THREE.BufferAttribute(vPos, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(vCol, 3));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.matrixWorldAutoUpdate = false; // vertices are already in world space
  mesh.matrixWorld.identity();

  function step(M) {
    inv.copy(M).invert();
    const nm = new THREE.Matrix3().setFromMatrix4(M);
    for (let s = 0; s < count; s++) {
      const base = s * per * 3, r = roots[s];
      tmp.copy(r.p).applyMatrix4(M);
      pos.set([tmp.x, tmp.y, tmp.z], base); prev.set([tmp.x, tmp.y, tmp.z], base);
      for (let k = 1; k < per; k++) {
        const i = base + k * 3;
        for (let c = 0; c < 3; c++) {
          const v = (pos[i + c] - prev[i + c]) * DAMPING;
          prev[i + c] = pos[i + c];
          pos[i + c] += v + (c === 1 ? -GRAVITY * STEP * STEP : 0);
        }
      }
      for (let it = 0; it < 3; it++) {
        for (let k = 1; k < per; k++) {
          const a = base + (k - 1) * 3, b = base + k * 3;
          tmp.set(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]);
          const d = tmp.length() || 1e-6, corr = (d - seg[s]) / d;
          if (k === 1) { pos[b] -= tmp.x * corr; pos[b + 1] -= tmp.y * corr; pos[b + 2] -= tmp.z * corr; }
          else { pos[a] += tmp.x * corr * 0.5; pos[a + 1] += tmp.y * corr * 0.5; pos[a + 2] += tmp.z * corr * 0.5; pos[b] -= tmp.x * corr * 0.5; pos[b + 1] -= tmp.y * corr * 0.5; pos[b + 2] -= tmp.z * corr * 0.5; }
        }
        // a little stiffness: each particle is drawn along the direction of the segment before it, and the first one leaves the scalp along its normal
        for (let k = 1; k < per; k++) {
          const i = base + k * 3;
          if (k === 1) tmp2.copy(r.n).applyMatrix3(nm).normalize();
          else tmp2.set(pos[i - 3] - pos[i - 6], pos[i - 2] - pos[i - 5], pos[i - 1] - pos[i - 4]).normalize();
          const w = k === 1 ? 0.22 : 0.07;
          pos[i] += (pos[i - 3] + tmp2.x * seg[s] - pos[i]) * w; pos[i + 1] += (pos[i - 2] + tmp2.y * seg[s] - pos[i + 1]) * w; pos[i + 2] += (pos[i - 1] + tmp2.z * seg[s] - pos[i + 2]) * w;
        }
      }
      for (let k = 1; k < per; k++) {
        const i = base + k * 3;
        tmp.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(inv);
        collide(tmp);
        tmp.applyMatrix4(M);
        pos[i] = tmp.x; pos[i + 1] = tmp.y; pos[i + 2] = tmp.z;
      }
    }
  }

  let acc = 0;
  function update(dt, camera) {
    const M = toWorld();
    acc += Math.min(dt, 0.05);
    while (acc >= STEP) { step(M); acc -= STEP; }
    // ribbons face the camera
    const cam = camera.position;
    for (let s = 0; s < count; s++) {
      for (let k = 0; k < per; k++) {
        const i = (s * per + k) * 3, a = Math.max(0, k - 1) * 3 + s * per * 3, b = Math.min(SEGS, k + 1) * 3 + s * per * 3;
        tmp.set(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]);
        tmp2.set(cam.x - pos[i], cam.y - pos[i + 1], cam.z - pos[i + 2]);
        tmp.cross(tmp2).normalize().multiplyScalar(0.0105 * (1 - 0.65 * (k / SEGS)));
        const o = (s * per + k) * 6;
        vPos[o] = pos[i] - tmp.x; vPos[o + 1] = pos[i + 1] - tmp.y; vPos[o + 2] = pos[i + 2] - tmp.z;
        vPos[o + 3] = pos[i] + tmp.x; vPos[o + 4] = pos[i + 1] + tmp.y; vPos[o + 5] = pos[i + 2] + tmp.z;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  // let it drape before the first frame
  for (let i = 0; i < 90; i++) step(M0);
  return { mesh, material, update };
}
