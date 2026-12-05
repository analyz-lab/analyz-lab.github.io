// A procedural hammer that spins as the page scrolls. The scroll position is the only input: no autoplay, no timers.
import * as THREE from '../vendor/three.module.min.js';
import * as textures from './textures.js';

const TURNS = 2.5;      // full turns over the whole intro
const EASE = 12;        // per second: higher follows the scroll more tightly

const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// A claw hammer: turned steel head, hickory handle with a ribbed rubber grip. Units are metres-ish; the handle runs along Y.
function buildHammer() {
  const steelMap = textures.steel();
  steelMap.repeat.set(1, 3);
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xa9b0b8, metalness: 1, roughness: 0.55, roughnessMap: steelMap, envMapIntensity: 1.2 });
  const polished = new THREE.MeshPhysicalMaterial({ color: 0xc4cad1, metalness: 1, roughness: 0.22 });
  const woodMap = textures.wood();
  woodMap.repeat.set(1, 2);
  const wood = new THREE.MeshPhysicalMaterial({ map: woodMap, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.85, metalness: 0 });

  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };

  // Handle, slightly oval, flaring a little at the bottom.
  const handle = [];
  for (let y = -1.05; y <= 0.62; y += 0.03) handle.push([0.033 + (y + 1.05) * 0.0075 + 0.016 * Math.exp(-(y + 1.05) / 0.06), y]);
  handle.unshift([0.001, -1.056]);
  const handleGeo = lathe(handle); handleGeo.scale(1, 1, 0.78); handleGeo.computeVertexNormals();
  add(handleGeo, wood);
  // Rubber grip with fine ribs.
  const grip = [];
  for (let y = -1.045; y <= -0.52; y += 0.012) grip.push([0.0415 + (y + 1.05) * 0.0075 + 0.0045 * Math.max(0, Math.sin((y + 1.05) * 125)) + 0.012 * Math.exp(-(y + 1.05) / 0.05), y]);
  grip.push([0.04, -0.515]);
  const gripGeo = lathe(grip); gripGeo.scale(1, 1, 0.78); gripGeo.computeVertexNormals();
  add(gripGeo, rubber);

  // Head: turned body with a chamfered, slightly domed striking face (axis along +X).
  const body = [
    [0.001, -0.115], [0.108, -0.115], [0.118, -0.108], [0.14, -0.07], [0.152, -0.01], [0.153, 0.1], [0.151, 0.19], [0.152, 0.2],
    [0.17, 0.215], [0.172, 0.222], [0.172, 0.3], [0.17, 0.318], [0.15, 0.336], [0.148, 0.337], [0.08, 0.342], [0.001, 0.344],
  ];
  const head = lathe(body, 96); head.rotateZ(-Math.PI / 2);
  const headMesh = add(head, steel);
  headMesh.position.y = 0.72;
  // Polished face.
  const faceRing = new THREE.Mesh(new THREE.CylinderGeometry(0.149, 0.149, 0.003, 64), polished);
  faceRing.rotation.z = -Math.PI / 2; faceRing.position.set(0.343, 0.72, 0); faceRing.castShadow = true; g.add(faceRing);

  // Claw: curved, tapering, with a slot between the two prongs.
  const sh = new THREE.Shape();
  sh.moveTo(-0.07, 0.135);
  sh.quadraticCurveTo(-0.34, 0.12, -0.56, -0.1);
  sh.lineTo(-0.545, -0.135);
  sh.quadraticCurveTo(-0.3, -0.01, -0.07, -0.138);
  sh.closePath();
  const claw = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 40 });
  claw.translate(0, 0, -0.1);
  const pos = claw.attributes.position;
  for (let i = 0; i < pos.count; i++) { // taper the width toward the tips
    const t = Math.min(1, Math.max(0, (-pos.getX(i) - 0.07) / 0.49));
    pos.setZ(i, pos.getZ(i) * (1 - 0.45 * t));
  }
  claw.computeVertexNormals();
  const clawMesh = add(claw, steel); clawMesh.position.y = 0.72;
  // Retaining wedge where the handle meets the head.
  const wedge = add(new THREE.BoxGeometry(0.012, 0.012, 0.09), polished);
  wedge.position.set(0, 0.84, 0);
  return g;
}

// A soft studio environment, so the steel has something to reflect.
function buildEnvironment(renderer) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(14, 14, 14), new THREE.MeshBasicMaterial({ color: 0x3a3f46, side: THREE.BackSide })));
  const panel = (color, size, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(0xfff3e0, 9, [-4, 6, 4]);
  panel(0xffffff, 5, [4, 1, 6]);
  panel(0xb8c8d8, 6, [-6, -1, 0]);
  panel(0x222428, 6, [0, -6, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  return env;
}

export function initHammer({ track, host }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer);
  scene.environmentIntensity = 0.9;

  // The wall sits behind the hammer so the hammer's shadow falls on it and moves as the hammer turns.
  const wallTex = textures.drywall();
  wallTex.map.repeat.set(1, 1);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(11, 8.25), new THREE.MeshStandardMaterial({ map: wallTex.map, bumpMap: wallTex.bumpMap, bumpScale: 2.2, roughness: 0.96, metalness: 0 }));
  wall.position.z = -1.5;
  wall.receiveShadow = true;
  scene.add(wall);

  const key = new THREE.SpotLight(0xffe9cf, 260, 0, 0.75, 0.85, 2);
  key.position.set(-3.6, 4.2, 4.6);
  key.target.position.set(0.2, -0.1, -1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 14;
  scene.add(key, key.target, new THREE.AmbientLight(0xbcc8d8, 0.25));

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
    pivot.position.x = camera.aspect > 1.1 ? 0.95 : 0; // wide screens: hammer to the right, text on the left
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
