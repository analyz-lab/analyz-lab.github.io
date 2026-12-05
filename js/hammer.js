// A procedural hammer that spins as the page scrolls. The scroll position is the only input: no autoplay, no timers.
import * as THREE from '../vendor/three.module.min.js';
import * as textures from './textures.js';

const TURNS = 2.5;      // full turns over the whole intro
const EASE = 12;        // per second: higher follows the scroll more tightly

const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// A tubular-steel claw hammer: forged head (round face, octagonal neck, split claw), chrome tube, perforated rubber grip.
function buildHammer() {
  const steelMap = textures.steel();
  steelMap.repeat.set(1, 3);
  const forged = new THREE.MeshPhysicalMaterial({ color: 0x8b9094, metalness: 1, roughness: 0.5, roughnessMap: steelMap, envMapIntensity: 1.1 });
  const faceted = forged.clone(); faceted.flatShading = true;
  const polished = new THREE.MeshPhysicalMaterial({ color: 0xc4cad1, metalness: 1, roughness: 0.25 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf2f5f8, metalness: 1, roughness: 0.07, envMapIntensity: 1.4 });
  const dots = textures.grip();
  const rubber = new THREE.MeshStandardMaterial({ map: dots.map, bumpMap: dots.bumpMap, bumpScale: 3, color: 0xffffff, roughness: 0.55, metalness: 0 });

  const g = new THREE.Group();
  const add = (geo, mat, parent = g) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // Chrome tube and the rubber grip over its lower part.
  const tube = add(new THREE.CylinderGeometry(0.038, 0.038, 0.62, 40), chrome); tube.position.y = 0.24;
  for (const y of [0.545, 0.525]) { const ring = add(new THREE.CylinderGeometry(0.056, 0.056, 0.016, 40), chrome); ring.position.y = y; }
  const profile = [];
  const top = -0.06, len = 0.66;
  profile.push([0.0005, top + 0.004]);
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, y = top - t * len;
    const swell = 0.056 + 0.02 * Math.pow(t, 0.7) - 0.005 * Math.pow(t, 6);
    const lip = i < 3 ? 0.014 * (i / 3) - 0.014 : 0; // rounded top edge
    profile.push([swell + lip, y]);
  }
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; profile.push([0.0715 * Math.cos(a), top - len - 0.02 * Math.sin(a)]); } // rounded end cap
  const gripGeo = lathe(profile); gripGeo.scale(1, 1, 0.86); gripGeo.computeVertexNormals();
  add(gripGeo, rubber);

  // Head (axis along X, centre at y = 0.72).
  const head = new THREE.Group(); head.position.y = 0.72; g.add(head);
  const mass = lathe([[0.001, -0.14], [0.1, -0.14], [0.14, -0.12], [0.172, -0.06], [0.182, 0.02], [0.176, 0.1], [0.168, 0.12], [0.001, 0.12]], 64);
  mass.rotateZ(-Math.PI / 2); add(mass, forged, head);
  const neck = new THREE.CylinderGeometry(0.152, 0.176, 0.13, 8, 1); neck.rotateY(Math.PI / 8); neck.rotateZ(-Math.PI / 2);
  add(neck, faceted, head).position.x = 0.17;
  const faceGeo = lathe([[0.001, 0.226], [0.124, 0.226], [0.14, 0.24], [0.15, 0.265], [0.152, 0.3], [0.146, 0.322], [0.124, 0.338], [0.07, 0.344], [0.001, 0.346]], 80);
  faceGeo.rotateZ(-Math.PI / 2); add(faceGeo, forged, head);
  const faceRing = add(new THREE.CylinderGeometry(0.118, 0.118, 0.004, 64), polished, head);
  faceRing.rotation.z = -Math.PI / 2; faceRing.position.x = 0.345;

  // Claw: two curved, tapering prongs with a slot between them; the tips hook toward the handle.
  const sh = new THREE.Shape();
  sh.moveTo(-0.08, 0.17);
  sh.quadraticCurveTo(-0.5, 0.17, -0.52, -0.14);
  sh.lineTo(-0.465, -0.15);
  sh.quadraticCurveTo(-0.4, 0.06, -0.08, -0.16);
  sh.closePath();
  for (const zc of [-0.062, 0.062]) {
    const prong = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 48 });
    prong.translate(0, 0, -0.045);
    const pos = prong.attributes.position;
    for (let i = 0; i < pos.count; i++) { // taper the width toward the tips
      const t = Math.min(1, Math.max(0, (-pos.getX(i) - 0.08) / 0.44));
      pos.setZ(i, pos.getZ(i) * (1 - 0.5 * t));
    }
    prong.translate(0, 0, zc);
    prong.computeVertexNormals();
    add(prong, forged, head);
  }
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
  hammer.scale.setScalar(1.3);
  hammer.position.y = -0.1; // centre the model's mass on the pivot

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
