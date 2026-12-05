// Skeletal muscles as tapered, fibre-textured lofts. Parts tagged `front` are the chest and belly
// muscles that the "open torso" option hides so the organs behind them can be seen.
import { THREE } from './viewer.js';
import { V, curve1d, loft, blob } from './organic.js';
import { SIDES, put } from './body-frame.js';

// Muscle belly: round cross-section that swells in the middle. flat < 1 flattens it.
const spindle = (rMax, { flat = 1, peak = 0.45, ends = 0.3 } = {}) => {
  const f = curve1d([[0, ends], [peak * 0.5, 0.88], [peak, 1], [(1 + peak) / 2, 0.85], [1, ends]]);
  return (t) => ({ rx: rMax * f(t), ry: rMax * f(t) * flat });
};

// Flat sheet: thickness `th` along the reference direction, width `w(t)` across it.
const sheet = (th, w) => (t) => ({ rx: th, ry: w(t) });

export function buildMuscles(mat) {
  const g = new THREE.Group();
  const add = (geom, name, front = false) => put(g, geom, mat, name, { front });
  const strand = (pts, sec, opts = {}) => loft(pts, sec, { radial: 14, ...opts });

  for (const [name, s] of SIDES) {
    const P = (x, y, z) => V(x * s, y, z);
    const out = V(s, 0, 0);

    // arm
    const d = add(blob((v) => v.set(v.x * 0.036, v.y * 0.072, v.z * 0.042)), `Deltoid (${name})`);
    d.position.set(0.212 * s, 1.385, -0.004); d.rotation.z = -0.12 * s;
    add(strand([P(0.19, 1.385, 0.026), P(0.225, 1.28, 0.026), P(0.255, 1.165, 0.012)], spindle(0.027, { peak: 0.4 }), { ref: out }), `Biceps (${name})`);
    add(strand([P(0.2, 1.39, -0.03), P(0.235, 1.28, -0.032), P(0.257, 1.165, -0.03)], spindle(0.031, { peak: 0.38 }), { ref: out }), `Triceps (${name})`);
    add(strand([P(0.262, 1.125, 0.014), P(0.275, 1.04, 0.026), P(0.292, 0.905, 0.034)], spindle(0.026, { peak: 0.25, ends: 0.2 }), { ref: out }), `Forearm flexors (${name})`);
    add(strand([P(0.266, 1.125, -0.012), P(0.282, 1.04, 0.0), P(0.298, 0.905, 0.018)], spindle(0.022, { peak: 0.25, ends: 0.2 }), { ref: out }), `Forearm extensors (${name})`);

    // chest and belly (front)
    add(strand([P(0.018, 1.37, 0.1), P(0.1, 1.38, 0.095), P(0.188, 1.38, 0.032)], sheet(0.009, curve1d([[0, 0.05], [0.5, 0.045], [1, 0.016]])), { ref: V(0, 0, 1), radial: 16 }), `Pectoralis major (${name})`, true);
    const seg = (t) => 0.82 + 0.18 * Math.pow(Math.abs(Math.sin(t * 4 * Math.PI)), 0.5);
    add(strand([P(0.026, 1.19, 0.099), P(0.026, 1.06, 0.095), P(0.026, 0.93, 0.086)], (t) => ({ rx: 0.008, ry: 0.027 * seg(t) }), { ref: V(0, 0, 1), radial: 14, steps: 70 }), `Rectus abdominis (${name})`, true);
    add(strand([P(0.15, 1.17, 0.045), P(0.115, 1.06, 0.075), P(0.07, 0.975, 0.082)], sheet(0.007, curve1d([[0, 0.05], [0.5, 0.04], [1, 0.025]])), { ref: V(0.6 * s, 0, 0.8), radial: 14 }), `External oblique (${name})`, true);
    for (let i = 0; i < 4; i++) {
      const y = 1.34 - i * 0.034;
      add(strand([P(0.158, y, 0.03), P(0.14 - i * 0.004, y - 0.012, 0.068), P(0.125 - i * 0.008, y - 0.028, 0.082)], spindle(0.0085, { flat: 1.2, ends: 0.5 }), { radial: 8, steps: 12 }), `Serratus anterior (${name})`, true);
    }

    // back and neck
    add(strand([P(0.03, 1.03, -0.098), P(0.12, 1.2, -0.09), P(0.2, 1.31, -0.04)], sheet(0.006, curve1d([[0, 0.012], [0.5, 0.075], [1, 0.02]])), { ref: V(0, 0, 1), radial: 14 }), `Latissimus dorsi (${name})`);
    add(strand([P(0.02, 1.555, -0.04), P(0.1, 1.484, -0.05), P(0.184, 1.456, -0.028)], sheet(0.005, curve1d([[0, 0.02], [0.5, 0.025], [1, 0.012]])), { ref: V(0, 0.3, 1), radial: 12 }), `Trapezius (${name})`);
    add(strand([P(0.016, 1.15, -0.1), P(0.08, 1.33, -0.099), P(0.16, 1.442, -0.06)], sheet(0.005, curve1d([[0, 0.018], [0.45, 0.04], [1, 0.02]])), { ref: V(0, 0, 1), radial: 12 }), `Trapezius (${name})`);
    add(strand([P(0.036, 1.0, -0.086), P(0.036, 1.2, -0.094), P(0.034, 1.42, -0.09)], (t) => ({ rx: 0.013, ry: 0.017 * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.1))) }), { ref: V(0, 0, 1), radial: 12 }), `Erector spinae (${name})`);
    add(strand([P(0.05, 1.628, -0.012), P(0.03, 1.55, 0.02), P(0.014, 1.462, 0.038)], spindle(0.0095, { flat: 1.3, ends: 0.5 }), { radial: 10 }), `Sternocleidomastoid (${name})`);
    const mm = add(blob((v) => v.set(v.x * 0.007, v.y * 0.024, v.z * 0.02)), `Masseter (${name})`);
    mm.position.set(0.056 * s, 1.62, 0.018);

    // hip and leg
    const gl = add(blob((v) => v.set(v.x * 0.074, v.y * 0.066, v.z * 0.044)), `Gluteus maximus (${name})`);
    gl.position.set(0.09 * s, 0.915, -0.082); gl.rotation.z = -0.25 * s;
    add(strand([P(0.092, 0.89, 0.048), P(0.094, 0.72, 0.054), P(0.092, 0.55, 0.048)], spindle(0.03, { peak: 0.4 }), { ref: out }), `Rectus femoris (${name})`);
    add(strand([P(0.125, 0.87, 0.01), P(0.122, 0.7, 0.03), P(0.106, 0.56, 0.04)], spindle(0.034, { peak: 0.45, flat: 0.8 }), { ref: out }), `Vastus lateralis (${name})`);
    add(strand([P(0.07, 0.72, 0.035), P(0.076, 0.6, 0.046), P(0.087, 0.54, 0.04)], spindle(0.03, { peak: 0.75, ends: 0.2 }), { ref: out }), `Vastus medialis (${name})`);
    add(strand([P(0.125, 0.955, 0.052), P(0.1, 0.8, 0.054), P(0.07, 0.62, 0.03), P(0.074, 0.5, 0.012)], spindle(0.0095, { flat: 1.3, ends: 0.7 }), { radial: 10 }), `Sartorius (${name})`);
    add(strand([P(0.046, 0.89, 0.018), P(0.062, 0.74, 0.012), P(0.074, 0.58, 0.005)], spindle(0.03, { peak: 0.3, flat: 0.8 }), { ref: out }), `Adductors (${name})`);
    add(strand([P(0.082, 0.88, -0.056), P(0.1, 0.72, -0.05), P(0.108, 0.52, -0.03)], spindle(0.03, { peak: 0.4, flat: 0.9 }), { ref: out }), `Biceps femoris (hamstring, ${name})`);
    add(strand([P(0.066, 0.88, -0.056), P(0.076, 0.72, -0.05), P(0.08, 0.52, -0.03)], spindle(0.024, { peak: 0.4 }), { ref: out }), `Semitendinosus (hamstring, ${name})`);
    add(strand([P(0.076, 0.49, -0.03), P(0.082, 0.4, -0.036), P(0.087, 0.2, -0.026)], spindle(0.034, { peak: 0.28, ends: 0.18 }), { ref: out }), `Gastrocnemius (calf, ${name})`);
    add(strand([P(0.1, 0.49, -0.026), P(0.098, 0.4, -0.034), P(0.09, 0.2, -0.026)], spindle(0.032, { peak: 0.28, ends: 0.18 }), { ref: out }), `Gastrocnemius (calf, ${name})`);
    add(strand([P(0.09, 0.42, -0.014), P(0.088, 0.3, -0.016), P(0.086, 0.14, -0.018)], spindle(0.028, { peak: 0.3, ends: 0.12 }), { ref: out }), `Soleus (${name})`);
    add(strand([P(0.1, 0.46, 0.032), P(0.092, 0.3, 0.032), P(0.086, 0.14, 0.028)], spindle(0.019, { peak: 0.2, ends: 0.12 }), { ref: out }), `Tibialis anterior (${name})`);
  }
  return g;
}

// Thin fibre stripes that run along each muscle (u around the muscle, v along it).
export function fiberTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 8;
  const x = c.getContext('2d');
  let level = 0.5;
  for (let i = 0; i < 256; i++) {
    level += (Math.random() - 0.5) * 0.35;
    level = Math.max(0.1, Math.min(0.9, level));
    const l = Math.round(150 + level * 105);
    x.fillStyle = `rgb(${l},${Math.round(l * 0.62)},${Math.round(l * 0.55)})`;
    x.fillRect(i, 0, 1, 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
