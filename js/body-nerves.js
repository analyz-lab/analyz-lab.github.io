// Nervous system (yellow) and the main blood vessels (arteries red, veins blue).
// Nerves and vessels in the limbs follow the limb's centre line and sit on the muscle surface.
import { THREE } from './viewer.js';
import { V, loft, taper } from './organic.js';
import { SIDES, J, spineZ, ribPoints, ribY, armPath, armR, legPath, legR, put } from './body-frame.js';

// Position on a limb at fraction t, angle deg around it (0 front, 90 outward, 180 back, -90 inward).
function limbPoint(path, radius, s, k = 0.84) {
  const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
  return (t, deg) => {
    const a = (deg * Math.PI) / 180, r = radius(t) * k + 0.004;
    return curve.getPointAt(t).add(V(Math.sin(a) * r * s, 0, Math.cos(a) * r));
  };
}
// Points along a limb: spec is [[t, deg], ...]
const along = (at, spec) => spec.map(([t, deg]) => at(t, deg));

export function buildNerves(mat) {
  const g = new THREE.Group();
  const nerve = (name, pts, r, o = {}) => put(g, taper(pts, [[0, r], [1, r * (o.end ?? 0.55)]], { radial: 6, ...o }), mat, name);
  const cordZ = (y) => spineZ(y) - 0.021;

  // spinal cord, cauda equina and nerve roots
  put(g, taper(Array.from({ length: 10 }, (_, i) => V(0, 1.55 - i * 0.05, cordZ(1.55 - i * 0.05))), [[0, 0.0075], [0.2, 0.0088], [0.6, 0.0065], [0.92, 0.0045], [1, 0.0012]], { radial: 10, steps: 90 }), mat, 'Spinal cord');
  for (let i = 0; i < 8; i++) {
    const dx = (i - 3.5) * 0.0028;
    put(g, taper([V(dx * 0.5, 1.105, cordZ(1.105)), V(dx, 1.0, cordZ(1.0)), V(dx * 1.5, 0.93, cordZ(0.93) - 0.004)], [[0, 0.0016], [1, 0.001]], { radial: 5, steps: 20 }), mat, 'Cauda equina');
  }
  for (const [name, s] of SIDES) {
    // thoracic spinal nerves run under each rib as intercostal nerves
    for (let k = 0; k < 12; k++) {
      const y = ribY(k), pts = ribPoints(k, s).slice(0, 10).map((p) => p.clone().add(V(-0.004 * s, -0.011, 0)));
      pts.unshift(V(0.004 * s, y + 0.004, cordZ(y)), V(0.021 * s, y, spineZ(y) - 0.016));
      put(g, taper(pts, [[0, 0.0016], [1, 0.0008]], { radial: 5, steps: 40 }), mat, `Intercostal nerves (${name})`);
    }
    // lumbar and sacral roots gather into the sciatic and femoral nerves
    for (let i = 0; i < 5; i++) {
      const y = 1.105 - i * 0.031;
      put(g, taper([V(0.003 * s, 1.1, cordZ(1.1)), V(0.016 * s, y + 0.012, cordZ(y)), V(0.04 * s, y - 0.006, spineZ(y) - 0.012), V(0.064 * s, y - 0.026, -0.042), V(0.076 * s, 0.975, -0.052)], [[0, 0.0016], [0.7, 0.0026], [1, 0.0036]], { radial: 6, steps: 36 }), mat, `Lumbar and sacral plexus (${name})`);
    }
    // cervical branches
    for (let i = 0; i < 4; i++) {
      const y = 1.545 - i * 0.012;
      put(g, taper([V(0.003 * s, y, cordZ(y)), V(0.02 * s, y, spineZ(y) - 0.012), V((0.045 + i * 0.006) * s, y + 0.01, -0.012), V((0.05 + i * 0.01) * s, y - 0.03, 0.008)], [[0, 0.0016], [1, 0.0009]], { radial: 5, steps: 20 }), mat, `Cervical nerves (${name})`);
    }
    // sympathetic chain with its ganglia
    const chain = Array.from({ length: 9 }, (_, i) => { const y = 1.5 - i * 0.075; return V(0.027 * s, y, spineZ(y) + 0.003); });
    put(g, loft(chain, (t) => ({ rx: 0.0024 * (1 + 0.55 * Math.abs(Math.sin(t * 40))), ry: 0.0024 }), { radial: 6, steps: 150 }), mat, `Sympathetic chain (${name})`);

    // brachial plexus and the three big arm nerves
    for (let i = 0; i < 5; i++) {
      const y = 1.525 - i * 0.015;
      put(g, taper([V(0.004 * s, y, cordZ(y)), V(0.025 * s, y, spineZ(y) - 0.012), V(0.075 * s, 1.48 - i * 0.004, -0.04), V(0.13 * s, 1.45 - i * 0.008, -0.02), V(0.172 * s, 1.41, 0.0)], [[0, 0.0018], [1, 0.0042]], { radial: 6, steps: 40 }), mat, `Brachial plexus (${name})`);
    }
    const at = limbPoint(armPath(s), armR, s, 0.88);
    const wrist = J(s).wrist;
    const digital = (rows) => rows.forEach(([dz, tipY]) => put(g, taper([V(wrist.x + 0.002 * s, 0.86, 0.034), V(0.304 * s, 0.79, 0.044 + dz), V(0.309 * s, tipY, 0.049 + dz)], [[0, 0.0016], [1, 0.0008]], { radial: 5, steps: 24 }), mat, `Hand nerves (${name})`));
    nerve(`Median nerve (${name})`, [V(0.17 * s, 1.405, 0.004), ...along(at, [[0.14, -72], [0.3, -58], [0.46, -22], [0.56, 6], [0.72, 8], [0.92, 5]]), V(0.296 * s, 0.862, 0.04)], 0.0034, { steps: 70 });
    nerve(`Ulnar nerve (${name})`, [V(0.17 * s, 1.405, -0.004), ...along(at, [[0.14, -98], [0.3, -118], [0.5, -135], [0.6, -112], [0.75, -88], [0.92, -66]]), V(0.292 * s, 0.862, 0.016)], 0.0032, { steps: 70 });
    nerve(`Radial nerve (${name})`, [V(0.172 * s, 1.4, -0.012), ...along(at, [[0.16, 165], [0.3, 150], [0.44, 105], [0.54, 70], [0.72, 62], [0.92, 55]]), V(0.304 * s, 0.86, 0.056)], 0.0032, { steps: 70 });
    digital([[0.021, 0.7], [0.007, 0.688], [-0.007, 0.69], [-0.02, 0.705]]);

    // leg
    const lt = limbPoint(legPath(s), legR, s, 0.86);
    nerve(`Sciatic nerve (${name})`, [V(0.076 * s, 0.975, -0.052), V(0.082 * s, 0.93, -0.066), ...along(lt, [[0.02, 160], [0.14, 178], [0.34, 182], [0.48, 180]])], 0.0055, { steps: 70, end: 0.7 });
    nerve(`Tibial nerve (${name})`, along(lt, [[0.48, 180], [0.58, 180], [0.74, 172], [0.9, -140], [0.97, -110]]), 0.0036, { steps: 50 });
    nerve(`Common peroneal nerve (${name})`, along(lt, [[0.48, 182], [0.55, 140], [0.6, 95], [0.7, 55], [0.84, 28], [0.97, 22]]), 0.0028, { steps: 50 });
    nerve(`Femoral nerve (${name})`, [V(0.07 * s, 1.0, -0.05), V(0.075 * s, 0.97, 0.02), ...along(lt, [[0.03, -28], [0.14, -26], [0.3, -34], [0.44, -70], [0.6, -84], [0.8, -82], [0.96, -62]])], 0.0034, { steps: 80, end: 0.4 });
    const foot = (pts) => put(g, taper(pts, [[0, 0.0018], [1, 0.0008]], { radial: 5, steps: 22 }), mat, `Foot nerves (${name})`);
    [[0, 0.19], [0.02, 0.185], [-0.02, 0.17]].forEach(([dx, tz]) => foot([V(0.085 * s, 0.07, 0.0), V((0.089 + dx) * s, 0.034, 0.1), V((0.092 + dx) * s, 0.022, tz)]));

    // vagus nerve: brainstem, down beside the windpipe and gullet to the stomach
    nerve(`Vagus nerve (${name})`, [V(0.012 * s, 1.55, -0.03), V(0.034 * s, 1.5, 0.002), V(0.036 * s, 1.43, -0.01), V(0.03 * s, 1.35, -0.04), V(0.02 * s, 1.27, -0.05), V(0.024 * s, 1.2, -0.02), V(0.044 * s, 1.15, 0.012)], 0.0032, { steps: 90 });

    // head: optic, trigeminal and facial nerves
    nerve(`Optic nerve (${name})`, [V(0.03 * s, 1.672, 0.064), V(0.016 * s, 1.67, 0.03), V(0.004 * s, 1.668, 0.014)], 0.0028, { steps: 14 });
    nerve(`Trigeminal nerve (${name})`, [V(0.014 * s, 1.598, -0.02), V(0.032 * s, 1.62, 0.015), V(0.04 * s, 1.64, 0.05)], 0.0028, { steps: 14 });
    [[V(0.036 * s, 1.68, 0.085), V(0.03 * s, 1.725, 0.085)], [V(0.04 * s, 1.645, 0.072), V(0.034 * s, 1.63, 0.092)], [V(0.04 * s, 1.62, 0.05), V(0.024 * s, 1.568, 0.07)]].forEach(([a, b]) =>
      put(g, taper([V(0.04 * s, 1.64, 0.05), a, b], [[0, 0.0018], [1, 0.0007]], { radial: 5, steps: 14 }), mat, `Trigeminal nerve (${name})`));
    for (const end of [V(0.052 * s, 1.675, 0.058), V(0.056 * s, 1.645, 0.068), V(0.05 * s, 1.61, 0.056), V(0.04 * s, 1.585, 0.04)]) {
      put(g, taper([V(0.012 * s, 1.598, -0.022), V(0.062 * s, 1.632, -0.012), end], [[0, 0.0018], [1, 0.0008]], { radial: 5, steps: 16 }), mat, `Facial nerve (${name})`);
    }
  }
  return g;
}

export function buildVessels(art, vein) {
  const g = new THREE.Group();
  const a = (name, pts, r, o = {}) => put(g, taper(pts, [[0, r], [1, r * (o.end ?? 0.6)]], { radial: 8, ...o }), art, name);
  const v = (name, pts, r, o = {}) => put(g, taper(pts, [[0, r], [1, r * (o.end ?? 0.6)]], { radial: 8, ...o }), vein, name);

  put(g, taper([V(0.014, 1.3, 0.03), V(0.008, 1.372, 0.012), V(0.03, 1.39, -0.026), V(0.036, 1.33, -0.05), V(0.026, 1.2, -0.052), V(0.012, 1.1, -0.054), V(0.002, 0.985, -0.05)],
    [[0, 0.0125], [0.25, 0.0105], [0.6, 0.0085], [1, 0.0065]], { radial: 14, steps: 120 }), art, 'Aorta');
  v('Superior vena cava', [V(-0.02, 1.435, 0.004), V(-0.022, 1.38, 0.006), V(-0.02, 1.325, 0.014)], 0.0095, { steps: 30, end: 1 });
  v('Inferior vena cava', [V(-0.014, 1.27, 0.005), V(-0.02, 1.2, -0.035), V(-0.016, 1.1, -0.054), V(-0.01, 0.985, -0.052)], 0.0105, { steps: 70, end: 0.9 });
  v('Pulmonary artery', [V(0.014, 1.31, 0.05), V(0.012, 1.362, 0.012), V(0.0, 1.372, -0.005)], 0.0095, { steps: 20, end: 0.9 });
  const pulm = (pts, r, name) => put(g, taper(pts, [[0, r], [1, r * 0.55]], { radial: 7, steps: 24 }), vein, name);

  for (const [name, s] of SIDES) {
    pulm([V(0.002 * s, 1.372, -0.004), V(0.04 * s, 1.355, -0.014), V(0.082 * s, 1.31, -0.012)], 0.0062, `Pulmonary artery (${name})`);
    put(g, taper([V(0.0 * s, 1.31, -0.012), V(0.04 * s, 1.318, -0.03), V(0.08 * s, 1.3, -0.02)], [[0, 0.005], [1, 0.0035]], { radial: 7, steps: 20 }), art, `Pulmonary vein (${name})`);
    put(g, taper([V(0.0 * s, 1.292, -0.016), V(0.042 * s, 1.285, -0.034), V(0.078 * s, 1.27, -0.02)], [[0, 0.005], [1, 0.0035]], { radial: 7, steps: 20 }), art, `Pulmonary vein (${name})`);

    // neck vessels
    a(`Carotid artery (${name})`, [V((s < 0 ? 0.004 : 0.028) * 1, 1.39, s < 0 ? 0.0 : -0.014), V(0.026 * s, 1.46, 0.012), V(0.032 * s, 1.55, 0.016), V(0.038 * s, 1.61, 0.016)], 0.0048, { steps: 40, end: 0.8 });
    v(`Jugular vein (${name})`, [V(0.04 * s, 1.61, 0.006), V(0.042 * s, 1.52, 0.006), V(0.036 * s, 1.45, 0.004), V(0.02 * s, 1.435, 0.004)], 0.0058, { steps: 40, end: 1 });

    // arm
    const arm = limbPoint(armPath(s), armR, s, 0.88);
    a(`Subclavian artery (${name})`, [V((s < 0 ? -0.008 : 0.03), 1.39, s < 0 ? 0.0 : -0.02), V(0.07 * s, 1.46, 0.02), V(0.13 * s, 1.465, 0.018), V(0.17 * s, 1.425, 0.004)], 0.0062, { steps: 40 });
    a(`Brachial artery (${name})`, [V(0.17 * s, 1.425, 0.004), ...along(arm, [[0.14, -64], [0.3, -52], [0.46, -26], [0.54, -8]])], 0.0048, { steps: 40, end: 0.8 });
    a(`Radial artery (${name})`, along(arm, [[0.54, -8], [0.64, 28], [0.8, 34], [0.97, 30]]), 0.0034, { steps: 30 });
    a(`Ulnar artery (${name})`, along(arm, [[0.54, -8], [0.64, -42], [0.8, -50], [0.97, -42]]), 0.0034, { steps: 30 });
    v(`Brachial vein (${name})`, along(arm, [[0.97, -35], [0.8, -60], [0.6, -50], [0.46, -42], [0.3, -78], [0.14, -88]]).concat([V(0.17 * s, 1.43, -0.002), V(0.12 * s, 1.455, 0.012)]), 0.0042, { steps: 60, end: 1 });

    // abdomen and leg
    const leg = limbPoint(legPath(s), legR, s, 0.86);
    a(`Common iliac artery (${name})`, [V(0.002 * s, 0.985, -0.05), V(0.04 * s, 0.945, -0.036), V(0.07 * s, 0.925, 0.012), V(0.075 * s, 0.945, 0.048)], 0.0055, { steps: 30 });
    v(`Common iliac vein (${name})`, [V(-0.008 * s, 0.985, -0.054), V(0.034 * s, 0.94, -0.042), V(0.062 * s, 0.915, 0.006), V(0.068 * s, 0.94, 0.044)], 0.006, { steps: 30 });
    a(`Femoral artery (${name})`, [V(0.075 * s, 0.945, 0.048), ...along(leg, [[0.08, -38], [0.25, -42], [0.4, -62], [0.48, -100], [0.52, -150]])], 0.0048, { steps: 60, end: 0.8 });
    v(`Femoral vein (${name})`, [V(0.068 * s, 0.94, 0.044), ...along(leg, [[0.08, -52], [0.25, -58], [0.4, -82], [0.48, -120], [0.52, -160]])], 0.0055, { steps: 60, end: 0.9 });
    a(`Tibial artery (${name})`, along(leg, [[0.52, -150], [0.6, -165], [0.78, -150], [0.94, -110]]), 0.0036, { steps: 40 });
    v(`Tibial vein (${name})`, along(leg, [[0.94, -92], [0.78, -135], [0.6, 172], [0.52, -168]]), 0.0038, { steps: 40, end: 1 });

    // kidneys
    a(`Renal artery (${name})`, [V(0.01 * s, 1.11, -0.052), V(0.036 * s, 1.1, -0.058), V(0.054 * s, 1.092, -0.056)], 0.0036, { steps: 16 });
    v(`Renal vein (${name})`, [V(-0.01 * s, 1.1, -0.054), V(0.034 * s, 1.092, -0.06), V(0.054 * s, 1.088, -0.056)], 0.0042, { steps: 16 });
  }
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3;
    put(g, taper([V(0, 1.1, -0.048), V(0.008 * u, 1.05, -0.002), V(0.08 * u, 1.0, 0.03 + 0.012 * (1 - Math.abs(u)))], [[0, 0.0035], [1, 0.0012]], { radial: 6, steps: 24 }), art, 'Mesenteric arteries');
  }
  return g;
}
