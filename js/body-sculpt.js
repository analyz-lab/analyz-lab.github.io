// Surface modelling for the realistic skin: chest, abdomen and back muscles are pressed into the torso
// surface, and the head gets a face, ears and short hair. Units: metres, y up, the body faces +z.
import { THREE } from './viewer.js';
import { V, blob, ellipsoidGeometry, noise3 } from './organic.js';

const g2 = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2 + (y / sy) ** 2));
const g1 = (x, s) => Math.exp(-((x / s) ** 2));
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Height of the surface change (positive = outward) at a point of the torso.
function relief(x, y, front, back) {
  const ax = Math.abs(x);
  let d = 0;
  // pectorals: a full mass with a clear lower edge and a groove along the breastbone
  d += front * 0.026 * g2(ax - 0.088, y - 1.335, 0.07, 0.048);
  d -= front * 0.007 * g1(y - 1.282, 0.009) * smooth(0.02, 0.05, ax) * (1 - smooth(0.13, 0.17, ax));
  d -= front * 0.008 * g1(x, 0.007) * smooth(1.2, 1.28, y) * (1 - smooth(1.4, 1.44, y));
  // collarbones and the upper chest
  d += front * 0.006 * g2(ax - 0.07, y - 1.43, 0.06, 0.012);
  // abdominals: two columns, four rows, with the groove down the middle and the lower outline
  for (const [yy, h, w] of [[1.215, 0.022, 1.0], [1.158, 0.022, 1.0], [1.1, 0.022, 1.05], [1.04, 0.024, 0.95]]) d += front * 0.0085 * w * g2(ax - 0.037, y - yy, 0.027, h);
  d -= front * 0.0055 * g1(x, 0.0055) * smooth(0.93, 1.0, y) * (1 - smooth(1.24, 1.28, y));
  d += front * 0.004 * g2(ax - 0.1, y - 1.1, 0.03, 0.09); // side of the waist: obliques
  d -= front * 0.004 * g1(y - 0.96, 0.012) * smooth(0.04, 0.09, ax) * (1 - smooth(0.13, 0.17, ax)); // hip crease
  // serratus: small bumps beside the ribs
  for (let k = 0; k < 4; k++) d += front * 0.0035 * g2(ax - 0.148, y - (1.255 - k * 0.032), 0.012, 0.012);
  // back: shoulder blades, the groove along the spine and the broad muscle at the side
  d += back * 0.012 * g2(ax - 0.09, y - 1.34, 0.055, 0.06);
  d -= back * 0.008 * g1(x, 0.01) * smooth(0.95, 1.1, y) * (1 - smooth(1.44, 1.5, y));
  d += back * 0.012 * g2(ax - 0.145, y - 1.2, 0.05, 0.12);
  d += back * 0.008 * g2(ax - 0.07, y - 1.46, 0.07, 0.03); // upper trapezius
  return d;
}

// Press the torso detail into a loft that surrounds the vertical axis.
export function sculptTorso(geometry) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count - 2; i++) { // the last two vertices are the end-cap centres
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const len = Math.hypot(x, z) || 1;
    const front = smooth(0.0, 0.07, z) , back = smooth(0.0, 0.07, -z);
    const d = relief(x, y, front, back);
    p.setXYZ(i, x + (x / len) * d * 0.55, y, z + (z / len) * d);
  }
  geometry.computeVertexNormals();
}

const grain = (() => {
  let t = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = 120 + Math.random() * 30; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
    t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10);
    return t;
  };
})();

// Fine skin grain; needs a canvas, so it is added when the scene is shown (not when the body is built).
export function addSkinGrain(material) {
  material.bumpMap = grain(); material.bumpScale = 0.35; material.needsUpdate = true;
}

export function skinMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xc58660, roughness: 0.58 });
}

// A head with brow, nose, lips, chin, eyes and short dark hair. Everything is flagged realOnly (hidden in X-ray view)
// except the skull-shaped surface, which uses the skin material like the rest of the body.
export function buildHead(skin, put, group) {
  const centre = V(0, 1.668, -0.008);
  const add = (geo, mat, name, at, o = {}) => {
    const m = put(group, geo, mat, name, o);
    m.position.copy(centre).add(at);
    return m;
  };
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.3 });
  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.25 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xa8604f, roughness: 0.5 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1c130d, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b120c, roughness: 0.55 });
  const only = { realOnly: true, keepMaterial: true };

  // skull and jaw: wider at the cheekbones, a firm jaw and chin
  const skull = blob((v) => {
    const down = Math.max(0, -v.y - 0.05);
    const jaw = 1 - 0.34 * Math.min(1, down / 0.95) ** 1.35;
    const cheek = 1 + 0.05 * g1(v.y + 0.2, 0.3);
    v.set(v.x * 0.079 * jaw * cheek, v.y * 0.112, v.z * (0.096 - 0.012 * Math.max(0, -v.y - 0.6) * 0));
    if (v.y < -0.045 && v.z > 0.0) v.z += 0.004 * g1(v.x, 0.03); // chin
  }, { w: 72, h: 54 });
  put(group, skull, skin, 'Head').position.copy(centre);

  // face
  add(ellipsoidGeometry(0.0105, 0.028, 0.02), skin, 'Head', V(0, -0.008, 0.088));          // nose bridge
  add(ellipsoidGeometry(0.0115, 0.0095, 0.0125), skin, 'Head', V(0, -0.034, 0.1));         // tip
  for (const s of [-1, 1]) add(ellipsoidGeometry(0.006, 0.008, 0.009), skin, 'Head', V(0.0105 * s, -0.036, 0.094)); // nostril wings
  add(ellipsoidGeometry(0.048, 0.006, 0.02), skin, 'Head', V(0, 0.031, 0.083));             // brow ridge
  add(ellipsoidGeometry(0.027, 0.0065, 0.011), lipMat, 'Head', V(0, -0.068, 0.078), only);   // upper lip
  add(ellipsoidGeometry(0.024, 0.0085, 0.012), lipMat, 'Head', V(0, -0.081, 0.075), only);  // lower lip
  add(ellipsoidGeometry(0.02, 0.014, 0.017), skin, 'Head', V(0, -0.094, 0.064));            // chin
  for (const s of [-1, 1]) {
    add(ellipsoidGeometry(0.0125, 0.0085, 0.011), eyeWhite, 'Head', V(0.032 * s, 0.017, 0.082), only);
    add(ellipsoidGeometry(0.0062, 0.0062, 0.003), iris, 'Head', V(0.032 * s, 0.017, 0.0925), only);
    add(ellipsoidGeometry(0.018, 0.0035, 0.008), browMat, 'Head', V(0.034 * s, 0.037, 0.088), only); // eyebrow
    // ear
    const ear = add(ellipsoidGeometry(0.008, 0.03, 0.018), skin, 'Head', V(0.079 * s, -0.004, -0.004));
    ear.rotation.set(0, 0, -0.1 * s);
  }

  // short dark hair: a cap over the skull with a longer top and a soft fringe, ending above the ears and at the nape
  const hair = blob((v) => {
    const top = Math.max(0, v.y);
    v.set(v.x * 0.0865, v.y * 0.121 + 0.004, v.z * 0.1035);
    v.multiplyScalar(1 + 0.05 * top + 0.012 * (noise3(v.x * 90, v.y * 90, v.z * 90) - 0.5) * 4);
  }, { w: 72, h: 40 });
  const hp = hair.attributes.position, clip = new Float32Array(hp.count);
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
    const hairline = 0.026 - 0.03 * (Math.abs(x) / 0.09) + 0.045 * smooth(0.03, 0.07, z) - 0.07 * smooth(-0.01, -0.07, z);
    clip[i] = y - hairline + 0.006 * (noise3(x * 120, y * 120, z * 120) - 0.5);
  }
  hair.setAttribute('clipV', new THREE.BufferAttribute(clip, 1));
  hairMat.side = THREE.DoubleSide;
  hairMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float clipV;\nvarying float vClip;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClip = clipV;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vClip;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vClip < 0.0) discard;');
  };
  add(hair, hairMat, 'Head', V(0, 0, 0), only);
}
