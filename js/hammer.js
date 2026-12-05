// A procedural hammer that spins as the page scrolls. The scroll position is the only input: no autoplay, no timers.
import * as THREE from '../vendor/three.module.min.js';

const TURNS = 2.5;      // full turns over the whole intro
const EASE = 12;        // per second: higher follows the scroll more tightly

function material(color, metalness, roughness) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

function buildHammer() {
  const steel = material(0xd5dce3, 1, 0.3);
  const darkSteel = material(0x7d8895, 1, 0.4);
  const wood = material(0x9a6a38, 0, 0.62);
  const g = new THREE.Group();
  const add = (geo, mat, pos, rot) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    g.add(m);
    return m;
  };
  // Handle: slightly tapered toward the head, with a flared knob at the bottom.
  add(new THREE.CylinderGeometry(0.052, 0.07, 1.7, 40), wood, [0, -0.15, 0]);
  add(new THREE.SphereGeometry(0.085, 32, 20), wood, [0, -1.0, 0]).scale.set(1, 0.55, 1);
  // Head: a block across the top of the handle, a flat striking face on one side and a wedge peen on the other.
  add(new THREE.BoxGeometry(0.52, 0.36, 0.36), steel, [0, 0.78, 0]);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 48), darkSteel, [0.36, 0.78, 0], [0, 0, Math.PI / 2]);
  add(new THREE.CylinderGeometry(0.2, 0.17, 0.05, 48), steel, [0.485, 0.78, 0], [0, 0, Math.PI / 2]);
  const peen = new THREE.CylinderGeometry(0.04, 0.19, 0.5, 4, 1);
  peen.rotateY(Math.PI / 4); // square cross-section aligned with the head block
  add(peen, steel, [-0.51, 0.78, 0], [0, 0, Math.PI / 2]).scale.set(1, 1, 0.55);
  // Collar where the handle enters the head.
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 32), darkSteel, [0, 0.58, 0]);
  return g;
}

// Soft studio light baked into an environment map, so the metal has something to reflect.
function buildEnvironment(renderer) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x4a5666, side: THREE.BackSide })));
  const panel = (color, size, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(0xffffff, 8, [0, 5.5, 2]);
  panel(0xffffff, 5, [0, 1, 5.5]);
  panel(0x9bf0e0, 4, [-5.5, 1, 1]);
  panel(0xc4b8ff, 4, [5.5, -1, 2]);
  panel(0xffd9c4, 4, [0, 0, -5.5]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  return env;
}

export function initHammer({ track, host }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer);
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.35));

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const hammer = buildHammer();
  const pivot = new THREE.Group();
  pivot.add(hammer);
  scene.add(pivot);
  hammer.position.y = -0.2; // centre the model's mass on the pivot

  let target = 0, current = 0, running = false, last = 0;

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole hammer in view on tall (phone) and wide screens.
    const dist = camera.aspect < 0.8 ? 7.4 : 5.6;
    camera.position.set(0, 0.2, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    draw();
  }

  function progress() {
    const r = track.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  }

  function draw() {
    pivot.rotation.y = current * TURNS * Math.PI * 2;
    pivot.rotation.z = 0.5 - current * 0.9;
    pivot.rotation.x = Math.sin(current * Math.PI) * 0.35;
    renderer.render(scene, camera);
  }

  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000); // frame-rate independent easing
    last = now;
    current += (target - current) * (1 - Math.exp(-EASE * dt));
    if (Math.abs(target - current) < 0.0004) { current = target; running = false; }
    draw();
    if (running) requestAnimationFrame(tick);
  }

  function onScroll() {
    target = progress();
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  }

  addEventListener('scroll', onScroll, { passive: true });
  new ResizeObserver(resize).observe(host);
  target = current = progress();
  resize();
  return { progress: () => target };
}
