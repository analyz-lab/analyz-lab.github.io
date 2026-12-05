// Builds a full 3D head from one front photo and its FaceMesh landmarks.
//  - the photo is draped over the face (depth from the landmark z estimates, smoothed) and fades out at its edge
//  - a smooth skull, ears and neck in the sampled skin colour make the head solid
//  - eyes are modelled balls (iris colour sampled from the photo) seen through the eyelid openings
//  - hair is a shell in the sampled hair colour
// Depth and the back of the head are estimates from one photo, so the shape is approximate.
import { THREE } from './viewer.js';
import { createHair } from './hair.js';
import { V, curve1d, loft, blob, tube, ellipsoidGeometry, noise3 as noiseHair } from './organic.js';

const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const EYE_LOOPS = [[33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382]];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Average colour of a small square of the photo around (x, y) in pixels.
function sampleColor(canvas, points, half = 3) {
  const ctx = canvas.getContext('2d');
  let r = 0, g = 0, b = 0, n = 0;
  for (const [px, py] of points) {
    const x0 = Math.max(0, Math.min(canvas.width - 2 * half, Math.round(px) - half));
    const y0 = Math.max(0, Math.min(canvas.height - 2 * half, Math.round(py) - half));
    const d = ctx.getImageData(x0, y0, 2 * half, 2 * half).data;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  }
  return new THREE.Color(r / n / 255, g / n / 255, b / n / 255).convertSRGBToLinear();
}

// Fine strand streaks (u along the head, v from the crown down) used as colour and bump for the hair.
function hairTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#808080';
  x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2600; i++) {
    const l = 90 + Math.random() * 110;
    x.strokeStyle = `rgba(${l},${l},${l},0.55)`;
    x.lineWidth = 1 + Math.random() * 1.5;
    const px = Math.random() * 512, py = Math.random() * 256, len = 14 + Math.random() * 40;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 3, py + len); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export function buildFaceMesh(lms, photoCanvas, profile = null) {
  const W = photoCanvas.width, H = photoCanvas.height;
  const pts = lms.slice(0, 468);
  const faceW = Math.abs(pts[234].x - pts[454].x) * W;
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
  const P = (i) => V(((pts[i].x - cx) * W) / faceW, (-(pts[i].y - cy) * H) / faceW, (-(pts[i].z - cz) * W) / faceW);
  const px = (i) => [pts[i].x * W, pts[i].y * H];

  // ----- face surface from the photo -----
  const positions = new Float32Array(468 * 3), uvs = new Float32Array(468 * 2);
  for (let i = 0; i < 468; i++) {
    const p = P(i);
    positions.set([p.x, p.y, p.z], i * 3);
    uvs.set([pts[i].x, 1 - pts[i].y], i * 2);
  }
  const eyeVerts = new Set(EYE_LOOPS.flat());
  const rawTris = meshTriangles().filter((t) => !t.every((v) => eyeVerts.has(v)));

  // smooth the depth noise of the landmark estimates (surface only, outline stays put)
  const nb = Array.from({ length: 468 }, () => new Set());
  for (const [a, b, c] of rawTris) { nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  for (let it = 0; it < 7; it++) {
    const next = positions.slice();
    for (let i = 0; i < 468; i++) {
      if (!nb[i].size) continue;
      let z = 0;
      for (const j of nb[i]) z += positions[j * 3 + 2];
      next[i * 3 + 2] = positions[i * 3 + 2] * 0.4 + (z / nb[i].size) * 0.6;
    }
    positions.set(next);
  }

  // A side photo gives the true depth along the middle of the face (nose, lips, chin). The difference to the
  // single-photo estimate is applied to the whole surface, fading out sideways from the midline.
  let usedProfile = false;
  if (profile) usedProfile = calibrateWithProfile(positions, profile);

  // fade the surface out over three rings of triangles at its edge
  const hops = new Array(468).fill(99);
  let frontier = [...new Set(FACE_OVAL)];
  frontier.forEach((i) => { hops[i] = 0; });
  for (let h = 1; h <= 3; h++) {
    const nextF = [];
    for (const i of frontier) for (const j of nb[i]) if (hops[j] > h) { hops[j] = h; nextF.push(j); }
    frontier = nextF;
  }
  const colors = new Float32Array(468 * 4);
  for (let i = 0; i < 468; i++) colors.set([1, 1, 1, smooth(0, 3.2, hops[i])], i * 4);

  // The mesh lists each triangle with arbitrary winding; orient all of them away from the middle of the head
  // so that the smooth vertex normals (and so the lighting of the skin) are consistent.
  const headCentre = V(0, 0.1, -0.8);
  const tris = rawTris.map(([a, b, c]) => {
    const A = V(positions[a * 3], positions[a * 3 + 1], positions[a * 3 + 2]), B = V(positions[b * 3], positions[b * 3 + 1], positions[b * 3 + 2]), C = V(positions[c * 3], positions[c * 3 + 1], positions[c * 3 + 2]);
    const n = B.clone().sub(A).cross(C.clone().sub(A));
    const out = A.clone().add(B).add(C).multiplyScalar(1 / 3).sub(headCentre);
    return n.dot(out) < 0 ? [a, c, b] : [a, b, c];
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  geometry.setIndex(tris.flat());
  geometry.computeVertexNormals();

  const at = (i) => V(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);

  // ----- colours from the photo -----
  const skinColor = sampleColor(photoCanvas, [px(50), px(280), px(205), px(425), px(151), px(9)]);
  const faceHpx = Math.abs(pts[152].y - pts[10].y) * H;
  const hairColor = sampleColor(photoCanvas, [-0.25, 0, 0.25].map((k) => [pts[10].x * W + k * faceW, Math.max(4, pts[10].y * H - 0.16 * faceHpx)]), 4);
  const eyeColor = (loop) => {
    const [x, y] = [loop[4], loop[12]].reduce((a, i) => [a[0] + px(i)[0] / 2, a[1] + px(i)[1] / 2], [0, 0]);
    const c = sampleColor(photoCanvas, [[x, y]], 2);
    const hsl = {};
    c.getHSL(hsl);
    return new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.4 + 0.1), Math.max(0.12, Math.min(0.45, hsl.l * 0.85)));
  };

  // ----- skull: width and depth follow the face outline, then close over the top -----
  const ring = FACE_OVAL.map(at);
  const chainWidth = (y) => {
    // half width of the face outline at height y (outline is y-monotone from chin to forehead on each side)
    const side = (sign) => {
      const chain = ring.filter((p) => p.x * sign >= 0 || p === ring[0]).sort((a, b) => a.y - b.y);
      const lo = at(152), hi = at(10);
      const c = [lo, ...chain.filter((p) => p !== lo && p !== hi), hi];
      if (y <= c[0].y) return 0;
      for (let i = 0; i < c.length - 1; i++) if (y <= c[i + 1].y) return Math.abs(c[i].x + ((c[i + 1].x - c[i].x) * (y - c[i].y)) / Math.max(1e-6, c[i + 1].y - c[i].y));
      return Math.abs(c[c.length - 1].x);
    };
    return (side(1) + side(-1)) / 2;
  };
  const yChin = at(152).y, yTopFace = at(10).y;
  const eyeY = (at(159).y + at(386).y) / 2;
  const vertexY = yChin + 1.42 * (yTopFace - yChin);
  const RX = 0.57, RZ = 0.64;
  const cap = (y) => Math.sqrt(Math.max(0, 1 - ((y - eyeY) / (vertexY - eyeY)) ** 2));
  const hw = (y) => {
    const faceHW = y <= yTopFace ? chainWidth(Math.max(y, yChin + 1e-4)) * 1.04 : 0;
    return y <= eyeY - 0.05 ? faceHW : faceHW + (RX * cap(y) - faceHW) * smooth(eyeY - 0.05, eyeY + 0.35, y);
  };
  const dz = (y) => (y > eyeY ? RZ * cap(y) : RZ * Math.pow(Math.max(0.0001, hw(y)) / hw(eyeY), 0.75));

  // the skull passes just behind the face outline
  let zc = 0;
  for (const p of ring) {
    const w = hw(p.y), sq = Math.sqrt(Math.max(0, 1 - (p.x / Math.max(w, 1e-3)) ** 2));
    zc += (p.z - 0.03 - dz(p.y) * sq) / ring.length;
  }

  // depth map of the face surface (z and edge fade) so the skull can follow it
  const GRID = 192;
  const bx0 = Math.min(...ring.map((p) => p.x)) - 0.1, bx1 = Math.max(...ring.map((p) => p.x)) + 0.1;
  const by0 = yChin - 0.1, by1 = yTopFace + 0.1;
  const zMap = new Float32Array(GRID * GRID).fill(NaN), aMap = new Float32Array(GRID * GRID);
  const gx = (x) => ((x - bx0) / (bx1 - bx0)) * (GRID - 1), gy = (y) => ((y - by0) / (by1 - by0)) * (GRID - 1);
  for (const [i0, i1, i2] of meshTriangles()) { // all triangles, so the eye openings do not leave pits in the skull
    const A = at(i0), B = at(i1), C = at(i2);
    const ax = gx(A.x), ay = gy(A.y), bx = gx(B.x), by = gy(B.y), cx2 = gx(C.x), cy2 = gy(C.y);
    const den = (by - cy2) * (ax - cx2) + (cx2 - bx) * (ay - cy2);
    if (Math.abs(den) < 1e-9) continue;
    for (let yy = Math.max(0, Math.floor(Math.min(ay, by, cy2))); yy <= Math.min(GRID - 1, Math.ceil(Math.max(ay, by, cy2))); yy++) {
      for (let xx = Math.max(0, Math.floor(Math.min(ax, bx, cx2))); xx <= Math.min(GRID - 1, Math.ceil(Math.max(ax, bx, cx2))); xx++) {
        const l1 = ((by - cy2) * (xx - cx2) + (cx2 - bx) * (yy - cy2)) / den, l2 = ((cy2 - ay) * (xx - cx2) + (ax - cx2) * (yy - cy2)) / den, l3 = 1 - l1 - l2;
        if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
        const z = l1 * A.z + l2 * B.z + l3 * C.z;
        if (!(zMap[yy * GRID + xx] >= z)) { zMap[yy * GRID + xx] = z; aMap[yy * GRID + xx] = l1 * colors[i0 * 4 + 3] + l2 * colors[i1 * 4 + 3] + l3 * colors[i2 * 4 + 3]; }
      }
    }
  }
  // The mesh has no triangles inside the eye openings. Fill every empty cell inside the face outline from its
  // neighbours, so the skull follows a closed surface there instead of poking through the openings.
  const inFace = (x, y) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      if ((ring[i].y > y) !== (ring[j].y > y) && x < ((ring[j].x - ring[i].x) * (y - ring[i].y)) / (ring[j].y - ring[i].y) + ring[i].x) inside = !inside;
    }
    return inside;
  };
  const gridX = (c) => bx0 + (c / (GRID - 1)) * (bx1 - bx0), gridY = (r) => by0 + (r / (GRID - 1)) * (by1 - by0);
  for (let pass = 0; pass < 60; pass++) {
    const nz = zMap.slice(), na = aMap.slice();
    let filled = 0;
    for (let y = 1; y < GRID - 1; y++) {
      for (let x = 1; x < GRID - 1; x++) {
        if (!Number.isNaN(zMap[y * GRID + x]) || !inFace(gridX(x), gridY(y))) continue;
        let n = 0, sz = 0, sa = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = zMap[(y + dy) * GRID + x + dx]; if (!Number.isNaN(v)) { n++; sz += v; sa += aMap[(y + dy) * GRID + x + dx]; } }
        if (n >= 2) { nz[y * GRID + x] = sz / n; na[y * GRID + x] = sa / n; filled++; }
      }
    }
    zMap.set(nz); aMap.set(na);
    if (!filled) break;
  }
  const surfaceAt = (x, y) => {
    const ix = Math.round(gx(x)), iy = Math.round(gy(y));
    if (ix < 0 || iy < 0 || ix >= GRID || iy >= GRID) return null;
    const z = zMap[iy * GRID + ix];
    return Number.isNaN(z) ? null : { z, a: aMap[iy * GRID + ix] };
  };
  const midY = (vertexY + yChin) / 2;
  // grow: how far outside the base skull; follow: sit just behind the photo surface where there is one
  const skullShape = (grow, follow) => (v) => {
    const y = yChin + ((v.y + 1) / 2) * (vertexY - yChin);
    const rho = Math.hypot(v.x, v.z);
    const dx = rho > 1e-6 ? v.x / rho : 0, dzv = rho > 1e-6 ? v.z / rho : 0;
    const x = dx * (hw(y) + grow);
    let z = zc + dzv * (dz(y) + grow);
    if (follow && dzv > 0) {
      const f = surfaceAt(x, y);
      if (f && f.a > 0) z += (f.z - 0.04 - z) * smooth(0, 1, f.a);
    }
    v.set(x, y, z);
  };

  const group = new THREE.Group();
  const parts = new THREE.Group();
  group.add(parts);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62, metalness: 0 });
  parts.add(new THREE.Mesh(blob(skullShape(0, true), { w: 120, h: 90 }), skinMat));

  // ears, between brow and nose-base height: a flattened outer shell, a rim and a darker inner bowl
  const earY = (at(105).y + at(2).y) / 2, earH = Math.abs(at(105).y - at(2).y) * 0.55;
  const earInner = new THREE.MeshStandardMaterial({ color: skinColor.clone().multiplyScalar(0.72), roughness: 0.7 });
  for (const sgn of [-1, 1]) {
    const ear = new THREE.Group();
    const shell = new THREE.Mesh(ellipsoidGeometry(0.018, earH * 0.82, 0.062), skinMat);
    const bowl = new THREE.Mesh(ellipsoidGeometry(0.012, earH * 0.5, 0.036), earInner);
    bowl.position.set(sgn * 0.012, -earH * 0.04, 0.008);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.085, 10, 40), skinMat);
    rim.scale.set(0.02, earH * 0.84, 0.066); rim.rotation.y = Math.PI / 2;
    rim.scale.set(0.066, earH * 0.84, 0.02); rim.rotation.set(0, Math.PI / 2, 0);
    ear.add(shell, bowl, rim);
    ear.position.set(sgn * (hw(earY) + 0.004), earY, zc - 0.03);
    ear.rotation.set(0, sgn * 0.5, sgn * -0.12);
    parts.add(ear);
  }
  // neck
  const neckTop = yChin + 0.12;
  parts.add(new THREE.Mesh(loft([V(0, neckTop, zc - 0.06), V(0, yChin - 0.35, zc - 0.1), V(0, yChin - 0.75, zc - 0.07)],
    (() => { const f = curve1d([[0, 0.3], [0.4, 0.31], [0.8, 0.4], [1, 0.62]]); return (t) => ({ rx: f(t), ry: f(t) * 0.92 }); })(), { radial: 36, steps: 24, ref: V(1, 0, 0) }), skinMat));

  // ----- face surface (photo) -----
  const texture = new THREE.CanvasTexture(photoCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: texture, vertexColors: true, transparent: true, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const skin = new THREE.Mesh(geometry, faceMat);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), new THREE.LineBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 0.8 }));
  wire.visible = false;
  parts.add(skin, wire);

  // ----- eyes: they look around, and the lids blink from time to time -----
  const eyes = [];
  for (const loop of EYE_LOOPS) {
    const c = loop.map(at).reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / loop.length);
    const R = 0.105;
    const eye = new THREE.Group();
    eye.position.set(c.x, c.y, c.z - 0.085);
    const ball = new THREE.Group();
    const cup = (r, theta, color, rough) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, theta), new THREE.MeshStandardMaterial({ color, roughness: rough })); m.rotation.x = Math.PI / 2; return m; };
    ball.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.MeshStandardMaterial({ color: 0xece8e0, roughness: 0.25 })));
    ball.add(cup(R * 1.004, 0.4, eyeColor(loop), 0.3));
    ball.add(cup(R * 1.008, 0.17, 0x050505, 0.2));
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(-0.025, 0.03, R * 1.0);
    ball.add(glint);
    eye.add(ball);
    // lid: a skin-coloured cap that swings from behind the brow down over the eye
    const lid = new THREE.Mesh(new THREE.SphereGeometry(R * 1.09, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), skinMat);
    eye.add(lid);
    parts.add(eye);
    eyes.push({ ball, lid });
  }

  // ----- hair -----
  const hairShell = blob(skullShape(0.035, false), { w: 110, h: 84 });
  const hp = hairShell.attributes.position;
  const hairBottom = (x, y, z) => {
    const zn = (z - zc) / Math.max(dz(y), 0.05);
    const back = yChin + 0.3 * (yTopFace - yChin);
    const side = earY + earH * 1.1;
    let b = back + (side - back) * smooth(-0.9, -0.1, zn);
    b += (yTopFace + 0.02 - b) * smooth(0.12, 0.62, zn);
    return b - 0.2 * smooth(0.2, 0.5, Math.abs(x)) * smooth(0.1, 0.6, zn);
  };
  // signed height above the hairline; the shader drops everything below it, so the edge is smooth and ragged
  const clip = new Float32Array(hp.count);
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
    clip[i] = y - hairBottom(x, y, z) + 0.05 * (noiseHair(x * 14, y * 14, z * 14) - 0.5);
  }
  hairShell.setAttribute('clipV', new THREE.BufferAttribute(clip, 1));
  const hairMap = hairTexture();
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, map: hairMap, bumpMap: hairMap, bumpScale: 1.4, roughness: 0.78, side: THREE.DoubleSide });
  hairMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float clipV;\nvarying float vClip;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClip = clipV;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vClip;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vClip < 0.0) discard;');
  };
  const hair = new THREE.Group();
  hair.add(new THREE.Mesh(hairShell, hairMat));
  parts.add(hair);

  // ----- facial nerves (yellow), just under the skin -----
  const nerveMat = new THREE.MeshStandardMaterial({ color: 0xf7e27a, roughness: 0.3, emissive: 0x6b5a10 });
  const nerves = new THREE.Group();
  for (const mirror of [false, true]) {
    const m = (i) => {
      if (!mirror) return i;
      if (MIRROR[i] === undefined) throw new Error(`No mirrored landmark for ${i}`);
      return MIRROR[i];
    };
    const L = (i) => at(m(i)).add(V(0, 0, -0.045)); // a landmark, just under the skin
    const between = (a, b, t) => L(a).lerp(L(b), t);
    const nerve = (pts, r) => nerves.add(new THREE.Mesh(tube(pts, r, { steps: 36 }), nerveMat));
    // facial nerve: leaves in front of the ear and fans out over the cheek
    const ear = L(234).add(V(mirror ? 0.08 : -0.08, 0.03, -0.05));
    nerve([ear, between(234, 21, 0.6), L(21), L(54), between(54, 105, 0.6)], 0.0065);
    nerve([ear, between(234, 33, 0.5).add(V(0, 0.03, 0)), L(33)], 0.0065);
    nerve([ear, L(205), between(205, 61, 0.55), L(61)], 0.0075);
    nerve([ear, between(234, 172, 0.55), L(172), between(172, 149, 0.6)], 0.0065);
    // trigeminal nerve: three branches that come out through small openings above the eye, below the eye and at the chin
    nerve([L(105).add(V(0, -0.025, -0.02)), L(105), between(105, 10, 0.5), between(105, 10, 0.85)], 0.0065);
    const inf = between(145, 50, 0.5).add(V(0, -0.03, 0));
    nerve([inf, between(129, 50, 0.4), L(129)], 0.006);
    nerve([inf, between(50, 37, 0.45), L(37)], 0.006);
    const men = between(172, 149, 0.35);
    nerve([men, between(172, 84, 0.6), L(84)], 0.006);
    nerve([men, between(149, 176, 0.5), L(176)], 0.006);
  }
  nerves.visible = false;
  parts.add(nerves);

  // spin around the middle of the head, not around the face landmarks' centre
  parts.position.set(0, -midY, -zc);
  parts.updateWorldMatrix(true, false);

  // ----- flowing hair: strands rooted on the scalp, simulated so they follow the movement of the head -----
  if (!hairShell.attributes.normal) hairShell.computeVertexNormals();
  const hn = hairShell.attributes.normal;
  const rand = mulberry(7);
  const roots = [];
  for (let tries = 0; roots.length < 1100 && tries < 40000; tries++) {
    const i = Math.floor(rand() * hp.count);
    if (clip[i] < 0.015) continue;
    const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), zn = (z - zc) / Math.max(dz(y), 0.05);
    const r = rand();
    const len = zn > 0.45 ? 0.12 + 0.07 * r : 0.22 + 0.28 * r * (0.6 + 0.4 * smooth(-0.2, -0.8, zn));
    roots.push({ p: V(x, y, z).addScaledVector(V(hn.getX(i), hn.getY(i), hn.getZ(i)), -0.012), n: V(hn.getX(i), hn.getY(i), hn.getZ(i)), len, shade: 0.75 + 0.5 * rand() });
  }
  const collide = (v) => {
    // head: stay outside the skull and the face surface
    if (v.y > yChin - 0.02 && v.y < vertexY + 0.1) {
      const ex = hw(v.y) + 0.03, ez = dz(v.y) + 0.03, lx = v.x, lz = v.z - zc;
      const d = (lx / ex) ** 2 + (lz / ez) ** 2;
      if (d < 1) { const k = 1 / Math.sqrt(Math.max(d, 1e-4)); v.x = lx * k; v.z = zc + lz * k; }
      if (v.z > zc) { const f = surfaceAt(v.x, v.y); if (f && f.a > 0.5 && v.z < f.z + 0.03) v.z = f.z + 0.03; }
    }
    // neck
    if (v.y < yChin + 0.05 && v.y > yChin - 0.9) {
      const lx = v.x, lz = v.z - (zc - 0.08), d = Math.hypot(lx, lz), R = 0.36;
      if (d < R) { const k = R / Math.max(d, 1e-4); v.x = lx * k; v.z = zc - 0.08 + lz * k; }
    }
    // shoulders
    if (v.y < yChin - 0.7) {
      const lx = v.x / 0.8, lz = (v.z - (zc - 0.08)) / 0.45, d = Math.hypot(lx, lz);
      if (d < 1) { const k = 1 / Math.max(d, 1e-4); v.x = lx * k * 0.8; v.z = zc - 0.08 + lz * k * 0.45; }
      if (v.y < yChin - 1.0) v.y = yChin - 1.0;
    }
  };
  const strands = createHair({ roots, color: hairColor, toWorld: () => parts.matrixWorld, collide });
  strands.mesh.name = 'hair-strands';
  hair.add(strands.mesh);

  // ----- eye movement and blinking -----
  const blink = { next: 1.5, t: -1 }, gaze = { x: 0, y: 0, tx: 0, ty: 0, next: 0 };
  const cam = new THREE.Vector3(), headPos = new THREE.Vector3(), q = new THREE.Quaternion(), local = new THREE.Vector3();
  let clock = 0;
  function animate(dt, camera) {
    clock += dt;
    // blink: close in 70 ms, open in 140 ms, every 2 to 6 s (sometimes twice)
    let b = 0;
    if (blink.t >= 0) {
      blink.t += dt;
      b = blink.t < 0.07 ? blink.t / 0.07 : Math.max(0, 1 - (blink.t - 0.07) / 0.14);
      if (blink.t > 0.21) { blink.t = -1; blink.next = clock + (Math.random() < 0.2 ? 0.25 : 2 + Math.random() * 4); }
    } else if (clock > blink.next) blink.t = 0;
    // gaze: mostly towards the viewer, with small jumps
    if (clock > gaze.next) { gaze.tx = (Math.random() - 0.5) * 0.5; gaze.ty = (Math.random() - 0.5) * 0.3; gaze.next = clock + 0.8 + Math.random() * 2.2; }
    parts.getWorldPosition(headPos); parts.getWorldQuaternion(q);
    cam.copy(camera.position); local.copy(cam).sub(headPos).applyQuaternion(q.invert());
    const toX = Math.max(-0.6, Math.min(0.6, Math.atan2(local.x, Math.max(0.1, local.z)))), toY = Math.max(-0.4, Math.min(0.4, Math.atan2(local.y, Math.max(0.1, local.z))));
    gaze.x += (toX * 0.6 + gaze.tx - gaze.x) * Math.min(1, dt * 14);
    gaze.y += (toY * 0.6 + gaze.ty - gaze.y) * Math.min(1, dt * 14);
    for (const { ball, lid } of eyes) {
      ball.rotation.set(-gaze.y, gaze.x, 0);
      lid.rotation.x = -1.45 + b * (1.45 + Math.PI / 2);
    }
    parts.updateWorldMatrix(true, false);
    strands.update(dt, camera);
  }

  group.userData = {
    skin, wire, hair, nerves, faceMat, skinMat, hairMat, texture, skinColor, triangles: tris.length, usedProfile, animate,
    setPhoto(on) { faceMat.map = on ? texture : null; faceMat.color.copy(on ? new THREE.Color(1, 1, 1) : skinColor); faceMat.needsUpdate = true; },
    setNerves(on) {
      nerves.visible = on;
      for (const m of [faceMat, skinMat, hairMat, strands.material]) { m.transparent = m === faceMat || on; m.opacity = on ? 0.32 : 1; m.depthWrite = !on; m.needsUpdate = true; }
    },
  };
  return group;
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Midline of the face from forehead to chin: the landmarks whose depth a side photo shows directly.
const MIDLINE = [10, 151, 9, 8, 168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 164, 0, 11, 12, 13, 14, 15, 16, 17, 18, 200, 199, 175, 152];

// Changes the z of the surface (positions, in head units) so that the midline follows the side photo.
// profile: { lms, W, H } from a side photo. Returns false when the side photo is not usable.
function calibrateWithProfile(positions, profile) {
  const { lms, W, H } = profile;
  const wp = (i) => [lms[i].x * W, lms[i].y * H];
  const frontY = (i) => positions[i * 3 + 1], frontZ = (i) => positions[i * 3 + 2];
  const hFront = frontY(10) - frontY(152), hSide = Math.abs(wp(152)[1] - wp(10)[1]);
  if (!(hSide > 20) || !(hFront > 0.3)) return false;
  const scale = hFront / hSide;
  // which way the person faces: the nose tip lies on the side of the face away from the ear
  const dir = wp(4)[0] > (wp(234)[0] + wp(454)[0]) / 2 ? 1 : -1;
  const side = MIDLINE.map((i) => dir * wp(i)[0] * scale);
  const front = MIDLINE.map(frontZ);
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const offset = mean(front) - mean(side);
  const delta = MIDLINE.map((i, k) => Math.max(-0.35, Math.min(0.35, side[k] + offset - front[k])));
  // the nose has to stand out of the face in the side photo, otherwise the side photo is not a profile
  if (Math.max(...side) - Math.min(...side) < 0.12) return false;
  const byY = MIDLINE.map((i, k) => [frontY(i), delta[k]]).sort((a, b) => a[0] - b[0]);
  const deltaAt = (y) => {
    if (y <= byY[0][0]) return byY[0][1];
    for (let k = 0; k < byY.length - 1; k++) if (y <= byY[k + 1][0]) return byY[k][1] + ((byY[k + 1][1] - byY[k][1]) * (y - byY[k][0])) / Math.max(1e-6, byY[k + 1][0] - byY[k][0]);
    return byY[byY.length - 1][1];
  };
  for (let i = 0; i < 468; i++) {
    const x = positions[i * 3], y = positions[i * 3 + 1];
    positions[i * 3 + 2] += 0.85 * deltaAt(y) * Math.exp(-((x / 0.4) ** 2));
  }
  return true;
}

// Left/right counterpart of the landmarks used for the nerve paths.
const MIRROR = {
  234: 454, 129: 358, 37: 267, 84: 314, 149: 378, 145: 374, 21: 251, 54: 284, 105: 334, 127: 356, 116: 345, 117: 346, 33: 263, 50: 280, 205: 425, 61: 291, 172: 397, 140: 369, 176: 400,
  107: 336, 10: 10, 119: 348, 36: 266, 143: 372, 58: 288, 175: 175,
};

// MediaPipe publishes the face mesh as edges (FACEMESH_TESSELATION). Every triangle of the mesh is a
// set of three landmarks that are all connected to each other, so the faces are recovered as 3-cliques.
let cachedTriangles = null;
function meshTriangles() {
  if (cachedTriangles) return cachedTriangles;
  const edges = window.FACEMESH_TESSELATION;
  if (!edges) throw new Error('Face mesh connections are not loaded');
  const adj = new Map();
  const link = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
  for (const [a, b] of edges) { link(a, b); link(b, a); }
  const seen = new Set();
  const tris = [];
  for (const [x, y] of edges) {
    const lo = Math.min(x, y), hi = Math.max(x, y);
    for (const c of adj.get(lo)) {
      if (c > hi && adj.get(hi).has(c) && !seen.has(`${lo},${hi},${c}`)) { seen.add(`${lo},${hi},${c}`); tris.push([lo, hi, c]); }
    }
  }
  cachedTriangles = tris;
  return tris;
}
