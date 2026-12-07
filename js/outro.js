// Closing scene below the footer: a desk lamp lights a pen, and as you scroll the pen's shadow writes "IT'S NOT OVER"
// on the wall. The words are cast by a hidden cut-out between the pen and the wall: it writes only to the shadow map,
// and its letters are revealed up to the point where the shadow of the pen tip falls.
import * as THREE from '../vendor/three.module.min.js';
import * as textures from './textures.js';
import { buildEnvironment } from './hammer.js';
import { settings } from './settings.js';
import { t } from './i18n.js';

const EASE = 10, WALL_Z = -1.5, WORDS_Z = -1.44, WORDS_W = 4.4, WORDS_H = 1.1;
const TEX_W = 2048, TEX_H = 512;
const LAMP = new THREE.Vector3(-1.5, 0.78, 1.2); // the bulb
const PEN_AT = 0.5; // the pen tip sits this far along the line from the bulb to the shadow it casts

function buildLamp() {
  const metal = new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: 0.85, roughness: 0.35, side: THREE.DoubleSide });
  const lamp = new THREE.Group();
  // Shade: an open cone, dark outside and lit inside.
  const profile = [[0.05, 0.2], [0.09, 0.16], [0.32, -0.12], [0.34, -0.16]].map(([x, y]) => new THREE.Vector2(x, y));
  const shade = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), metal);
  const inner = new THREE.Mesh(new THREE.LatheGeometry(profile.map((v) => new THREE.Vector2(v.x * 0.97, v.y)), 48),
    new THREE.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffd9a0, emissiveIntensity: 0.6, side: THREE.BackSide }));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 9 }));
  bulb.position.y = -0.04;
  const head = new THREE.Group();
  head.add(shade, inner, bulb);
  // Arm: a rod from a joint above the shade, reaching up and to the left out of the frame.
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), metal);
  joint.position.set(0.05, 0.3, 0);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 3, 16), metal);
  arm.geometry.translate(0, 1.5, 0);
  arm.position.copy(joint.position);
  arm.rotation.z = 0.75;
  lamp.add(head, joint, arm);
  lamp.userData = { head, inner, bulb };
  return lamp;
}

function buildPen() {
  const pen = new THREE.Group();
  const barrel = new THREE.MeshStandardMaterial({ color: 0x101114, metalness: 0.3, roughness: 0.28 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dce2, metalness: 1, roughness: 0.18 });
  // Profile from the tip (y = 0) to the end, turned around the pen axis.
  const pts = [[0, 0], [0.006, 0.004], [0.012, 0.03], [0.03, 0.11], [0.034, 0.14], [0.036, 0.6], [0.034, 0.95], [0.03, 0.97], [0, 0.975]];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40), barrel);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0365, 0.0365, 0.03, 40), chrome);
  ring.position.y = 0.62;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 24), chrome);
  tip.rotation.x = Math.PI; tip.position.y = 0.015;
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.3, 0.008), chrome);
  clip.position.set(0, 0.78, 0.042);
  [body, ring, tip, clip].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  pen.add(body, ring, tip, clip);
  return pen;
}

// White letters on black, revealed from the left up to `reveal` (0..1). Returns the x (0..1) of the writing edge.
function paintWords(ctx, text, reveal) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  let size = 300;
  ctx.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`;
  size = Math.floor(size * Math.min(1, (TEX_W * 0.94) / ctx.measureText(text).width));
  ctx.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`;
  const width = ctx.measureText(text).width, x0 = (TEX_W - width) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, x0 + width * reveal, TEX_H);
  ctx.clip();
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0, TEX_H / 2);
  ctx.restore();
  return (x0 + width * reveal) / TEX_W;
}

export function initOutro({ track, host }) {
  let started = false;
  // Build the scene only when the visitor gets near the end of the page.
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting || started) return;
    started = true;
    obs.disconnect();
    start(track, host);
  }, { rootMargin: '100% 0px' }).observe(track);
}

function start(track, host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer);
  scene.environmentIntensity = 0.35;

  const wallTex = textures.drywall();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(11, 8.25), new THREE.MeshStandardMaterial({ map: wallTex.map, bumpMap: wallTex.bumpMap, bumpScale: 2.2, roughness: 0.96 }));
  wall.position.z = WALL_Z;
  wall.receiveShadow = true;
  scene.add(wall, new THREE.AmbientLight(0xbcc8d8, 0.05));

  const lamp = buildLamp();
  scene.add(lamp);

  const light = new THREE.SpotLight(0xffe2b8, 0, 0, 0.95, 0.55, 2);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.01;
  light.shadow.radius = 4;
  light.shadow.camera.near = 0.3;
  light.shadow.camera.far = 8;
  light.target.position.set(0.5, -0.35, WALL_Z);
  scene.add(light, light.target);
  function placeLamp(at) {
    lamp.position.copy(at);
    light.position.copy(at);
    lamp.userData.head.lookAt(light.target.position);
    lamp.userData.head.rotateX(Math.PI / 2); // the shade's opening faces down its local -y
  }

  // The hidden cut-out that casts the words.
  const canvas = Object.assign(document.createElement('canvas'), { width: TEX_W, height: TEX_H });
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  const words = new THREE.Mesh(new THREE.PlaneGeometry(WORDS_W, WORDS_H), new THREE.MeshBasicMaterial({ alphaMap: tex, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
  words.position.set(0.5, -0.35, WORDS_Z);
  words.castShadow = true;
  scene.add(words);

  const pen = buildPen();
  scene.add(pen);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  let target = 0, current = 0, running = false, last = 0, painted = -1, lang = '', edgeU = 0;
  const edge = new THREE.Vector3(), tipAt = new THREE.Vector3(), up = new THREE.Vector3();

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Phones: smaller words and the lamp higher up, so everything stays in the narrow frame.
    const narrow = camera.aspect < 0.8;
    words.scale.setScalar(narrow ? 0.55 : 1);
    words.position.x = narrow ? 0 : 0.5;
    light.target.position.x = words.position.x;
    placeLamp(narrow ? new THREE.Vector3(-0.75, 1.75, 1.2) : LAMP);
    camera.position.set(0, 0.1, narrow ? 10.5 : 6.2);
    camera.lookAt(0.15, -0.1, 0);
    camera.updateProjectionMatrix();
    draw();
  }

  const progress = () => { const r = track.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };

  function draw() {
    // 0 to 0.15: the lamp flickers on. 0.2 to 0.85: the pen writes. Then it lifts away.
    const on = Math.min(1, current / 0.15);
    const flicker = on < 1 ? (Math.sin(current * 900) > 0.2 ? 1 : 0.25) : 1;
    light.intensity = 55 * on * flicker;
    lamp.userData.bulb.material.emissiveIntensity = 9 * on * flicker;
    lamp.userData.inner.material.emissiveIntensity = 1.4 * on * flicker;

    const write = Math.min(1, Math.max(0, (current - 0.2) / 0.65));
    const text = t('outro.words');
    const step = Math.round(write * 160) / 160;
    if (step !== painted || text !== lang) { edgeU = paintWords(ctx, text, step); tex.needsUpdate = true; painted = step; lang = text; }

    // Where the writing edge lands on the wall, and the pen tip on the line from the bulb to it.
    const wobble = Math.sin(write * 60) * 0.12 * (write > 0 && write < 1 ? 1 : 0);
    edge.set(words.position.x + (edgeU - 0.5) * WORDS_W * words.scale.x, words.position.y + wobble, WALL_Z);
    tipAt.copy(lamp.position).lerp(edge, PEN_AT);
    const lift = Math.max(0, (current - 0.85) / 0.15);
    tipAt.z += lift * 0.6; tipAt.y += lift * 0.3;
    pen.position.copy(tipAt);
    // The pen leans back towards the viewer and to the right, like a hand writing.
    up.set(0.45, 0.35, 0.82).normalize();
    pen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (settings.fps && now - last < 1000 / settings.fps - 1) { requestAnimationFrame(tick); return; }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    current += settings.reduceMotion ? target - current : (target - current) * (1 - Math.exp(-EASE * dt));
    if (Math.abs(target - current) < 0.0004) { current = target; running = false; }
    draw();
    if (running) requestAnimationFrame(tick);
  }
  function onScroll() {
    target = progress();
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  }
  addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('languagechange', () => { painted = -1; draw(); });
  new ResizeObserver(resize).observe(host);
  target = current = progress();
  resize();
}
