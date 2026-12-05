// 3D anatomy viewer. The body is built from code (no downloaded model): skin, muscles, skeleton, organs,
// nerves and blood vessels, each its own layer. Proportions are those of a generic adult, not of a person.
// Subject faces +z. The subject's right side is -x (as in a person standing in front of you).
import { THREE, SpinView } from './viewer.js';
import { partLabel } from './i18n.js';
import { buildSkin } from './body-frame.js';
import { skinMaterial, addSkinGrain } from './body-sculpt.js';
import { loadCharacter, FACES } from './character.js';
import { buildSkeleton } from './body-bones.js';
import { buildMuscles, fiberTexture } from './body-muscles.js';
import { buildOrgans } from './body-organs.js';
import { buildNerves, buildVessels } from './body-nerves.js';

export function buildBody() {
  const skinReal = skinMaterial();
  const skinXray = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0);
      vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
      gl_FragColor = vec4(vec3(0.35,0.78,1.0) * f * 1.15, f * 0.8); }`,
  });
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
  const muscleMat = std(0xc65a4e, { roughness: 0.5 });
  const nerveMat = std(0xf7e27a, { roughness: 0.3, emissive: 0x6b5a10 });

  const skin = buildSkin(skinReal);
  const muscles = buildMuscles(muscleMat);
  const skeleton = buildSkeleton(std(0xebe3cf, { roughness: 0.55 }), std(0xc9d6d2, { roughness: 0.6 }), std(0x2b2724));
  const organs = buildOrgans((c, o) => std(c, o));
  const nerves = buildNerves(nerveMat);
  const vessels = buildVessels(std(0xc4262e, { roughness: 0.35 }), std(0x2f5db3, { roughness: 0.35 }));

  const body = new THREE.Group();
  body.add(skin, muscles, skeleton, organs, nerves, vessels);
  body.position.y = -0.9; // centre the body on the pivot
  return { body, skin, muscles, skeleton, organs, nerves, vessels, skinReal, skinXray, muscleMat };
}

const LAYERS = ['muscles', 'organs', 'skeleton', 'nerves', 'vessels'];

export function initAnatomy() {
  const container = document.getElementById('body-canvas');
  // Whole-body camera distance: farther back on tall (phone) screens so the figure is not cropped.
  const fullDist = () => (container.clientWidth / Math.max(1, container.clientHeight) < 1 ? 3.7 : 3.05);
  const view = new SpinView(container, { distance: fullDist(), minFactor: 0.2 });
  const parts = buildBody();
  addSkinGrain(parts.skinReal);
  parts.muscleMat.map = fiberTexture();
  parts.muscleMat.needsUpdate = true;
  view.pivot.add(parts.body);

  const boxes = Object.fromEntries([...document.querySelectorAll('input[data-layer]')].map((b) => [b.dataset.layer, b]));
  const cutBox = document.getElementById('body-cut');
  let mode = 'real';
  const setSkinMaterial = (mat) => parts.skin.traverse((m) => { if (m.isMesh && !m.userData.keepMaterial) m.material = mat; });

  let character = null;
  const faceBtns = document.querySelectorAll('#char-face button');
  function apply() {
    const xray = mode === 'xray';
    parts.skin.visible = xray || !character; // the realistic view shows the Blender character instead of the procedural skin
    if (character) character.group.visible = !xray;
    faceBtns.forEach((b) => { b.disabled = !character; });
    document.getElementById('face-picker').hidden = xray;
    setSkinMaterial(xray ? parts.skinXray : parts.skinReal);
    parts.skin.traverse((m) => { if (m.userData.realOnly) m.visible = !xray; });
    for (const name of LAYERS) {
      boxes[name].disabled = !xray;
      parts[name].visible = xray && boxes[name].checked;
    }
    cutBox.disabled = !xray || !boxes.muscles.checked;
    for (const m of parts.muscles.children) m.visible = !(m.userData.front && cutBox.checked);
    document.querySelectorAll('#body-mode button').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  }
  document.getElementById('body-mode').addEventListener('click', (e) => {
    const m = e.target.closest('button')?.dataset.mode;
    if (m) { mode = m; apply(); }
  });
  Object.values(boxes).forEach((b) => b.addEventListener('change', apply));
  cutBox.addEventListener('change', apply);
  document.getElementById('body-reset').addEventListener('click', () => { view.resetView(); view.focus(0.9, fullDist()); });
  document.getElementById('body-focus').addEventListener('click', (e) => {
    const f = e.target.closest('button')?.dataset.focus;
    if (f === 'full') view.focus(0.9, fullDist());
    if (f === 'torso') view.focus(1.22, 1.15);
    if (f === 'head') view.focus(1.64, 0.55);
  });
  apply();
  faceBtns.forEach((b) => b.addEventListener('click', () => {
    if (!character) throw new Error('The character has not loaded yet');
    character.setFace(b.dataset.face);
    faceBtns.forEach((o) => o.classList.toggle('active', o === b));
  }));
  loadCharacter().then((c) => {
    character = c; c.group.position.y = -0.9; view.pivot.add(c.group); view.onFrame = (dt) => c.update(dt);
    faceBtns[0].classList.add('active'); apply();
    document.getElementById('body-loading').hidden = true;
  });

  // Hover: show the name of the front-most visible part under the pointer.
  const ray = new THREE.Raycaster();
  const label = document.getElementById('body-label');
  let hoveredName = null;
  const showLabel = () => { label.textContent = hoveredName ? partLabel(hoveredName) : ' '; };
  const el = view.renderer.domElement;
  el.addEventListener('pointermove', (e) => {
    if (view.dragging) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), view.camera);
    const groups = [parts.skin, ...LAYERS.map((n) => parts[n])].filter((g) => g.visible);
    const targets = groups.flatMap((g) => g.children.filter((c) => c.visible).flatMap((c) => (c.isMesh ? [c] : c.children)));
    // In X-ray mode the skin is only a ghost, so ignore it.
    const hits = ray.intersectObjects(targets, false).filter((h) => mode !== 'xray' || !isSkin(h.object, parts.skin));
    hoveredName = hits.length ? hits[0].object.userData.name : null;
    showLabel();
  });
  el.addEventListener('pointerleave', () => { hoveredName = null; showLabel(); });
  document.addEventListener('languagechange', showLabel);
  return { view, parts, setMode: (m) => { mode = m; apply(); } };
}

function isSkin(obj, skin) {
  for (let o = obj; o; o = o.parent) if (o === skin) return true;
  return false;
}
