// Skeleton: skull, spine, rib cage, shoulder girdle, pelvis, arm and leg bones.
import { THREE } from './viewer.js';
import { V, curve1d, loft, tube, taper, blob, ellipsoidGeometry } from './organic.js';
import { SIDES, J, spineZ, ribPoints, ribY, sternumZ, sternumYAtRib, put } from './body-frame.js';

export function buildSkeleton(bone, cartilage, dark) {
  const g = new THREE.Group();

  // ----- skull and jaw -----
  put(g, ellipsoidGeometry(0.074, 0.082, 0.094), bone, 'Skull').position.set(0, 1.69, -0.012);
  put(g, ellipsoidGeometry(0.04, 0.032, 0.036), bone, 'Skull').position.set(0, 1.628, 0.052);
  for (const [, s] of SIDES) {
    put(g, ellipsoidGeometry(0.014, 0.014, 0.02), bone, 'Skull').position.set(0.046 * s, 1.652, 0.058);
    put(g, ellipsoidGeometry(0.018, 0.019, 0.012), dark, 'Skull').position.set(0.03 * s, 1.672, 0.084);
    put(g, tube([V(0.05 * s, 1.652, 0.05), V(0.068 * s, 1.655, 0.02), V(0.07 * s, 1.655, -0.008)], 0.0045), bone, 'Skull');
  }
  const jawKnots = [[0, 0.008], [0.5, 0.01], [1, 0.008]];
  put(g, taper([V(-0.066, 1.668, -0.012), V(-0.063, 1.6, -0.006), V(-0.046, 1.572, 0.04), V(0, 1.557, 0.076), V(0.046, 1.572, 0.04), V(0.063, 1.6, -0.006), V(0.066, 1.668, -0.012)], jawKnots, { radial: 10 }), bone, 'Mandible (jaw)');

  // ----- spine -----
  const addVertebra = (y, r, h, name, spine) => {
    const z = spineZ(y);
    put(g, new THREE.CylinderGeometry(r, r * 1.05, h, 16), bone, name).position.set(0, y, z);
    put(g, taper([V(0, y, z - r * 0.8), V(0, y - 0.004, z - r - spine * 0.6), V(0, y - spine * 0.35, z - r - spine)], [[0, 0.006], [1, 0.0035]], { radial: 6, steps: 6 }), bone, name);
  };
  for (let i = 0; i < 7; i++) addVertebra(1.545 - i * 0.0105, 0.0125 + i * 0.0006, 0.0085, 'Cervical vertebrae', 0.022);
  for (let k = 0; k < 12; k++) addVertebra(ribY(k), 0.0155 + k * 0.0006, 0.019, 'Thoracic vertebrae', 0.03);
  for (let i = 0; i < 5; i++) addVertebra(1.105 - i * 0.031, 0.024, 0.024, 'Lumbar vertebrae', 0.03);
  put(g, loft([V(0, 0.965, spineZ(0.965)), V(0, 0.9, -0.058), V(0, 0.845, -0.052)], (t) => ({ rx: 0.046 * (1 - t * 0.75), ry: 0.02 * (1 - t * 0.5) }), { radial: 16, ref: V(1, 0, 0) }), bone, 'Sacrum');
  put(g, taper([V(0, 0.848, -0.052), V(0, 0.82, -0.046)], [[0, 0.007], [1, 0.002]], { radial: 6, steps: 5 }), bone, 'Sacrum');

  // ----- rib cage -----
  const stZ = (y) => sternumZ(y);
  const stWidth = curve1d([[0, 0.026], [0.12, 0.031], [0.16, 0.021], [0.8, 0.02], [0.9, 0.012], [1, 0.004]]);
  put(g, loft([V(0, 1.458, stZ(1.458)), V(0, 1.4, stZ(1.4)), V(0, 1.3, stZ(1.3)), V(0, 1.22, stZ(1.22)), V(0, 1.17, stZ(1.2))], (t) => ({ rx: stWidth(t), ry: 0.006 }), { radial: 14, ref: V(1, 0, 0) }), bone, 'Sternum');
  const costalTarget = (k, s) => {
    if (k < 7) { const y = sternumYAtRib(k); return V(0.012 * s, y, stZ(y) + 0.002); }
    return V((0.032 + (k - 7) * 0.02) * s, 1.19 - (k - 7) * 0.02, 0.086 - (k - 7) * 0.006);
  };
  for (const [name, s] of SIDES) {
    for (let k = 0; k < 12; k++) {
      const pts = ribPoints(k, s);
      const thick = k === 0 ? 0.0095 : 0.0075;
      put(g, loft(pts, (t) => ({ rx: thick * (1 - t * 0.2), ry: 0.0028 + 0.0008 * (1 - t) }), { radial: 8, ref: V(0, 1, 0) }), bone, `Rib ${k + 1} (${name})`);
      if (k < 10) {
        const end = pts[pts.length - 1], target = costalTarget(k, s);
        const mid = end.clone().lerp(target, 0.5); mid.y += k < 7 ? 0.012 : 0.018; mid.z += 0.004;
        put(g, loft([end, mid, target], () => ({ rx: 0.0062, ry: 0.0034 }), { radial: 8, steps: 14, ref: V(0, 1, 0) }), cartilage, `Costal cartilage (${name})`);
      }
    }
  }

  for (const [name, s] of SIDES) {
    const j = J(s);
    // ----- shoulder girdle and arm -----
    put(g, taper([V(0.012 * s, 1.455, 0.046), V(0.06 * s, 1.463, 0.05), V(0.12 * s, 1.464, 0.02), V(0.178 * s, 1.452, -0.016)], [[0, 0.0075], [1, 0.0058]], { radial: 8 }), bone, `Clavicle (${name})`);
    const sc = put(g, blob((v) => v.set(v.x * 0.055 * (0.3 + 0.7 * (v.y + 1) / 2), v.y * 0.075, v.z * 0.006)), bone, `Scapula (${name})`);
    sc.position.set(0.1 * s, 1.34, -0.092); sc.rotation.y = s * 0.28;
    put(g, taper([V(0.178 * s, 1.41, 0), V(0.19 * s, 1.405, -0.004), V(0.222 * s, 1.27, -0.01), j.elbow], [[0, 0.019], [0.08, 0.0135], [0.5, 0.0125], [0.92, 0.0155], [1, 0.0175]], { radial: 12 }), bone, `Humerus (${name})`);
    put(g, taper([V(0.256 * s, 1.15, -0.024), V(0.275 * s, 1.02, 0.0), V(0.292 * s, 0.89, 0.013)], [[0, 0.011], [0.4, 0.0075], [1, 0.0065]], { radial: 8 }), bone, `Ulna (${name})`);
    put(g, taper([V(0.265 * s, 1.14, 0.012), V(0.285 * s, 1.02, 0.016), V(0.304 * s, 0.89, 0.04)], [[0, 0.0075], [0.5, 0.0075], [1, 0.0115]], { radial: 8 }), bone, `Radius (${name})`);
    put(g, ellipsoidGeometry(0.017, 0.014, 0.022), bone, `Hand bones (${name})`).position.set(0.3 * s, 0.868, 0.03);
    [[0.021, 0.12], [0.007, 0.13], [-0.007, 0.125], [-0.02, 0.11]].forEach(([dz, len]) => {
      put(g, taper([V(0.302 * s, 0.85, 0.03 + dz * 0.9), V(0.306 * s, 0.79, 0.04 + dz), V(0.31 * s, 0.85 - len, 0.047 + dz)], [[0, 0.0045], [0.45, 0.0038], [1, 0.0028]], { radial: 6, steps: 14 }), bone, `Hand bones (${name})`);
    });
    put(g, taper([V(0.29 * s, 0.85, 0.045), V(0.285 * s, 0.8, 0.072), V(0.288 * s, 0.765, 0.086)], [[0, 0.005], [1, 0.003]], { radial: 6, steps: 10 }), bone, `Hand bones (${name})`);

    // ----- pelvis -----
    const wing = put(g, blob((v) => v.set(v.x * 0.012, v.y * 0.062, v.z * (0.07 - 0.015 * Math.max(0, -v.y)))), bone, `Pelvis (hip bone, ${name})`);
    wing.position.set(0.118 * s, 1.0, -0.02); wing.rotation.y = s * 0.55; wing.rotation.z = s * 0.1;
    put(g, taper([V(0.098 * s, 0.93, -0.02), V(0.09 * s, 0.9, 0.0), V(0.05 * s, 0.885, 0.04), V(0.012 * s, 0.872, 0.052)], [[0, 0.013], [1, 0.0085]], { radial: 8 }), bone, `Pelvis (hip bone, ${name})`);
    put(g, taper([V(0.09 * s, 0.9, -0.01), V(0.082 * s, 0.865, -0.04), V(0.07 * s, 0.855, -0.05)], [[0, 0.012], [1, 0.011]], { radial: 8, steps: 8 }), bone, `Pelvis (hip bone, ${name})`);

    // ----- leg -----
    put(g, taper([j.hip, V(0.11 * s, 0.888, 0), V(0.114 * s, 0.845, 0), V(0.107 * s, 0.68, 0.012), V(0.093 * s, 0.52, 0.013)], [[0, 0.0215], [0.07, 0.0125], [0.16, 0.0165], [0.4, 0.0135], [0.85, 0.0145], [1, 0.027]], { radial: 12 }), bone, `Femur (${name})`);
    put(g, ellipsoidGeometry(0.02, 0.025, 0.011), bone, `Patella (kneecap, ${name})`).position.set(0.09 * s, 0.508, 0.046);
    put(g, taper([V(0.09 * s, 0.495, 0.013), V(0.087 * s, 0.3, 0.0), V(0.082 * s, 0.092, -0.004)], [[0, 0.026], [0.12, 0.017], [0.7, 0.012], [1, 0.019]], { radial: 12 }), bone, `Tibia (${name})`);
    put(g, taper([V(0.118 * s, 0.49, 0.0), V(0.113 * s, 0.3, -0.008), V(0.108 * s, 0.092, -0.012)], [[0, 0.009], [0.5, 0.0065], [1, 0.0105]], { radial: 8 }), bone, `Fibula (${name})`);
    const fx = curve1d([[0, 0.028], [0.45, 0.036], [1, 0.026]]), fy = curve1d([[0, 0.022], [0.45, 0.012], [1, 0.007]]);
    put(g, loft([V(0.086 * s, 0.062, -0.035), V(0.09 * s, 0.032, 0.12), V(0.092 * s, 0.02, 0.19)], (t) => ({ rx: fx(t), ry: fy(t) }), { radial: 12, ref: V(1, 0, 0) }), bone, `Foot bones (${name})`);
  }
  return g;
}
