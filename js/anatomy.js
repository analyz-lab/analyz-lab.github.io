// Generic, stylized 3D body for learning. Built from simple shapes; proportions are approximate.
// Subject faces +z. The subject's right side is -x (as in a person standing in front of you).
import { THREE, SpinView } from './viewer.js';
import { partLabel } from './i18n.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

function place(mesh, a, b) {
  const dir = b.clone().sub(a);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
  return dir.length();
}

function named(mesh, name, group) {
  mesh.userData.name = name;
  group.add(mesh);
  return mesh;
}

function ellipsoid(group, name, c, r, mat, rotZ = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), mat);
  m.position.set(...c);
  m.scale.set(...r);
  m.rotation.z = rotZ;
  return named(m, name, group);
}

function capsule(group, name, a, b, r, mat) {
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(len - 2 * r, 0.001), 8, 18), mat);
  place(m, a, b);
  return named(m, name, group);
}

// A muscle belly: an ellipsoid stretched along a-b.
function belly(group, name, a, b, r, k, off, mat) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat);
  const len = place(m, a, b);
  m.position.add(V(...off));
  m.scale.set(r, (len * k) / 2, r);
  return named(m, name, group);
}

// Mirror helper: build the same part on the subject's right (-x) and left (+x).
const sides = (fn) => [['right', -1], ['left', 1]].forEach(([n, s]) => fn(n, s));

export function buildBody() {
  const skinReal = new THREE.MeshStandardMaterial({ color: 0xd8a98c, roughness: 0.72 });
  const skinXray = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0);
      vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
      gl_FragColor = vec4(vec3(0.35,0.8,1.0) * f * 1.3, f * 0.9); }`,
  });
  const muscleMat = new THREE.MeshStandardMaterial({ color: 0xb03a3a, roughness: 0.55, transparent: true, opacity: 0.6, depthWrite: false });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.6, transparent: true, opacity: 0.85 });
  const organ = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.5 });

  const skin = new THREE.Group(), muscles = new THREE.Group(), skeleton = new THREE.Group(), organs = new THREE.Group();
  const body = new THREE.Group();
  body.add(skin, muscles, skeleton, organs);

  // Joints (y up, metres). Right side uses -x.
  const J = (s) => ({
    shoulder: V(0.19 * s, 1.45, 0), elbow: V(0.29 * s, 1.17, 0.01), wrist: V(0.37 * s, 0.93, 0.03),
    hip: V(0.09 * s, 0.92, 0), knee: V(0.095 * s, 0.5, 0.01), ankle: V(0.09 * s, 0.08, 0),
  });

  // ---------- skin ----------
  ellipsoid(skin, 'Torso', [0, 1.18, 0], [0.2, 0.3, 0.12], skinReal);
  ellipsoid(skin, 'Pelvis', [0, 0.92, 0], [0.17, 0.12, 0.11], skinReal);
  capsule(skin, 'Shoulder line', V(-0.19, 1.44, 0), V(0.19, 1.44, 0), 0.065, skinReal);
  capsule(skin, 'Neck', V(0, 1.5, 0), V(0, 1.6, 0.01), 0.053, skinReal);
  ellipsoid(skin, 'Head', [0, 1.675, 0.005], [0.093, 0.115, 0.105], skinReal);
  ellipsoid(skin, 'Nose', [0, 1.665, 0.105], [0.016, 0.026, 0.02], skinReal);
  sides((n, s) => {
    const j = J(s);
    capsule(skin, `Upper arm (${n})`, j.shoulder, j.elbow, 0.05, skinReal);
    capsule(skin, `Forearm (${n})`, j.elbow, j.wrist, 0.04, skinReal);
    ellipsoid(skin, `Hand (${n})`, [j.wrist.x + 0.012 * s, j.wrist.y - 0.06, j.wrist.z], [0.025, 0.07, 0.035], skinReal);
    capsule(skin, `Thigh (${n})`, j.hip, j.knee, 0.082, skinReal);
    capsule(skin, `Lower leg (${n})`, j.knee, j.ankle, 0.056, skinReal);
    ellipsoid(skin, `Foot (${n})`, [j.ankle.x, 0.035, 0.06], [0.04, 0.035, 0.1], skinReal);
  });

  // ---------- muscles ----------
  sides((n, s) => {
    const j = J(s);
    ellipsoid(muscles, `Pectoralis major (${n})`, [0.08 * s, 1.36, 0.075], [0.085, 0.06, 0.04], muscleMat);
    ellipsoid(muscles, `Deltoid (${n})`, [0.225 * s, 1.43, 0], [0.055, 0.075, 0.06], muscleMat);
    belly(muscles, `Biceps (${n})`, j.shoulder, j.elbow, 0.036, 0.85, [0, 0, 0.025], muscleMat);
    belly(muscles, `Triceps (${n})`, j.shoulder, j.elbow, 0.036, 0.85, [0, 0, -0.025], muscleMat);
    belly(muscles, `Forearm muscles (${n})`, j.elbow, j.wrist, 0.032, 0.8, [0, 0, 0], muscleMat);
    ellipsoid(muscles, `Latissimus dorsi (${n})`, [0.11 * s, 1.25, -0.085], [0.08, 0.13, 0.03], muscleMat);
    ellipsoid(muscles, `External oblique (${n})`, [0.125 * s, 1.1, 0.06], [0.04, 0.1, 0.05], muscleMat);
    ellipsoid(muscles, `Erector spinae (${n})`, [0.035 * s, 1.16, -0.1], [0.025, 0.19, 0.03], muscleMat);
    ellipsoid(muscles, `Gluteus maximus (${n})`, [0.09 * s, 0.9, -0.09], [0.085, 0.075, 0.07], muscleMat);
    belly(muscles, `Quadriceps (${n})`, j.hip, j.knee, 0.06, 0.85, [0, 0, 0.02], muscleMat);
    belly(muscles, `Hamstrings (${n})`, j.hip, j.knee, 0.052, 0.8, [0, 0, -0.025], muscleMat);
    belly(muscles, `Gastrocnemius (calf, ${n})`, V(j.knee.x, 0.46, j.knee.z), V(j.ankle.x, 0.22, j.ankle.z), 0.042, 1.0, [0, 0, -0.02], muscleMat);
    belly(muscles, `Tibialis anterior (${n})`, V(j.knee.x, 0.44, j.knee.z), j.ankle, 0.026, 0.8, [0, 0, 0.03], muscleMat);
    [[1.2, 'upper'], [1.11, 'middle'], [1.02, 'lower']].forEach(([y, part]) =>
      ellipsoid(muscles, `Rectus abdominis, ${part} (${n})`, [0.03 * s, y, 0.1], [0.028, 0.04, 0.02], muscleMat));
    belly(muscles, `Sternocleidomastoid (${n})`, V(0.02 * s, 1.5, 0.03), V(0.05 * s, 1.6, 0.0), 0.014, 1.0, [0, 0, 0.01], muscleMat);
  });
  ellipsoid(muscles, 'Trapezius', [0, 1.46, -0.075], [0.14, 0.09, 0.03], muscleMat);

  // ---------- skeleton ----------
  ellipsoid(skeleton, 'Skull', [0, 1.69, 0], [0.083, 0.095, 0.095], boneMat);
  ellipsoid(skeleton, 'Mandible (jaw)', [0, 1.615, 0.045], [0.052, 0.03, 0.05], boneMat);
  for (let i = 0; i < 17; i++) {
    const y = 0.98 + (i * (1.52 - 0.98)) / 16;
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.022, 12), boneMat);
    v.position.set(0, y, -0.05 - 0.012 * Math.sin((i / 16) * Math.PI));
    named(v, 'Vertebra', skeleton);
  }
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 40), boneMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 1.46 - t * 0.26, 0.0);
    const w = 0.105 + 0.045 * Math.sin(Math.min(1, t * 1.6 + 0.2) * Math.PI * 0.8);
    ring.scale.set(w, 0.095 + 0.015 * t, 1);
    named(ring, 'Rib', skeleton);
  }
  const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, 0.012), boneMat);
  sternum.position.set(0, 1.37, 0.095);
  named(sternum, 'Sternum', skeleton);
  const pelvis = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 28), boneMat);
  pelvis.rotation.x = Math.PI / 2;
  pelvis.scale.set(1.15, 0.9, 1.3);
  pelvis.position.set(0, 0.93, 0);
  named(pelvis, 'Pelvis (hip bones)', skeleton);
  sides((n, s) => {
    const j = J(s);
    capsule(skeleton, `Clavicle (${n})`, V(0.01 * s, 1.47, 0.06), V(0.19 * s, 1.46, 0.01), 0.009, boneMat);
    capsule(skeleton, `Humerus (${n})`, j.shoulder, j.elbow, 0.014, boneMat);
    capsule(skeleton, `Radius and ulna (${n})`, j.elbow, j.wrist, 0.012, boneMat);
    capsule(skeleton, `Femur (${n})`, j.hip, j.knee, 0.022, boneMat);
    capsule(skeleton, `Tibia (${n})`, j.knee, j.ankle, 0.018, boneMat);
    ellipsoid(skeleton, `Kneecap (${n})`, [j.knee.x, j.knee.y, j.knee.z + 0.04], [0.02, 0.025, 0.012], boneMat);
  });

  // ---------- organs ----------
  ellipsoid(organs, 'Brain', [0, 1.7, -0.005], [0.07, 0.055, 0.078], organ(0xe8a2b0));
  capsule(organs, 'Trachea', V(0, 1.43, 0.02), V(0, 1.56, 0.015), 0.01, organ(0xbfd3e6));
  sides((n, s) => {
    ellipsoid(organs, `Lung (${n})`, [0.09 * s, 1.31, -0.005], [0.07, 0.115, 0.065], organ(0xd98aa0));
    ellipsoid(organs, `Kidney (${n})`, [0.07 * s, 1.08, -0.06], [0.022, 0.04, 0.02], organ(0x8c3b3b));
  });
  ellipsoid(organs, 'Heart', [0.025, 1.28, 0.045], [0.04, 0.052, 0.04], organ(0xc0262d), 0.5);
  ellipsoid(organs, 'Liver', [-0.07, 1.17, 0.025], [0.095, 0.045, 0.06], organ(0x7a3a22));
  ellipsoid(organs, 'Stomach', [0.06, 1.15, 0.035], [0.045, 0.06, 0.04], organ(0xe0a07a), -0.5);
  const gut = new THREE.Mesh(new THREE.TorusKnotGeometry(0.06, 0.02, 140, 12, 3, 4), organ(0xe6b1a0));
  gut.position.set(0, 0.99, 0.02);
  gut.scale.set(1.15, 0.85, 0.7);
  named(gut, 'Intestines', organs);
  ellipsoid(organs, 'Bladder', [0, 0.9, 0.04], [0.03, 0.03, 0.03], organ(0xe3d27a));

  body.position.y = -0.9; // centre the body on the pivot
  return { body, skin, muscles, skeleton, organs, skinReal, skinXray, muscleMat, boneMat };
}

export function initAnatomy() {
  const container = document.getElementById('body-canvas');
  const view = new SpinView(container, { distance: 3.3 });
  const parts = buildBody();
  view.pivot.add(parts.body);
  view.pivot.rotation.y = 0;

  const layerBoxes = [...document.querySelectorAll('input[data-layer]')];
  let mode = 'real';
  const setSkinMaterial = (mat) => parts.skin.children.forEach((m) => { m.material = mat; });

  function apply() {
    const xray = mode === 'xray';
    setSkinMaterial(xray ? parts.skinXray : parts.skinReal);
    for (const box of layerBoxes) {
      box.disabled = !xray;
      parts[box.dataset.layer].visible = xray && box.checked;
    }
    parts.skin.visible = true;
    document.querySelectorAll('#body-mode button').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  }
  document.getElementById('body-mode').addEventListener('click', (e) => {
    const m = e.target.closest('button')?.dataset.mode;
    if (m) { mode = m; apply(); }
  });
  layerBoxes.forEach((b) => b.addEventListener('change', apply));
  document.getElementById('body-reset').addEventListener('click', () => view.resetView());
  apply();

  // Hover: show the name of the front-most visible part under the pointer.
  const ray = new THREE.Raycaster();
  const label = document.getElementById('body-label');
  let hoveredName = null;
  const showLabel = () => { label.textContent = hoveredName ? partLabel(hoveredName) : '\u00a0'; };
  const el = view.renderer.domElement;
  el.addEventListener('pointermove', (e) => {
    if (view.dragging) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), view.camera);
    const targets = [parts.skin, parts.muscles, parts.skeleton, parts.organs].filter((g) => g.visible).flatMap((g) => g.children);
    // In X-ray mode the skin is only a ghost, so ignore it unless nothing else is under the pointer.
    const hits = ray.intersectObjects(targets, false);
    const hit = mode === 'xray' ? hits.find((h) => h.object.parent !== parts.skin) : hits[0];
    hoveredName = hit ? hit.object.userData.name : null;
    showLabel();
  });
  el.addEventListener('pointerleave', () => { hoveredName = null; showLabel(); });
  document.addEventListener('languagechange', showLabel);
  return { view, parts, setMode: (m) => { mode = m; apply(); } };
}
