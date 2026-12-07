// A procedural hammer that spins as the page scrolls. The scroll position is the only input: no autoplay, no timers.
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import * as textures from './textures.js';
import { createEtching } from './etch.js';

const TURNS = 2.5;      // full turns over the whole intro
import { settings } from './settings.js';

const EASE = 12;        // per second: higher follows the scroll more tightly

// A soft studio environment, so the steel has something to reflect.
export function buildEnvironment(renderer) {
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

  // Words cut into the wall as the page scrolls.
  const etching = createEtching();
  etching.mesh.position.z = wall.position.z + 0.004;
  scene.add(etching.mesh);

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
  // The hammer is modelled in Blender (tools/build_hammer.py) and loaded as a GLB; centre it on the pivot so it spins about its middle.
  const hammer = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.add(hammer);
  scene.add(pivot);
  new GLTFLoader().loadAsync('assets/hammer.glb').then((gltf) => {
    const model = gltf.scene;
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(model);
    model.position.sub(box.getCenter(new THREE.Vector3()));
    hammer.add(model);
    hammer.scale.setScalar(1.25);
    draw();
  });

  let target = 0, current = 0, running = false, last = 0;

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return; // intro hidden in the settings
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole hammer in view on tall (phone) and wide screens.
    const dist = camera.aspect < 0.8 ? 7.4 : 5.6;
    pivot.position.x = camera.aspect > 1.1 ? 1.25 : 0; // wide screens: hammer to the right, text on the left
    camera.position.set(0, 0.2, dist);
    const wallDist = dist - wall.position.z;
    const visibleH = 2 * wallDist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const base = etching.mesh.position.z;
    etching.layout(visibleH * camera.aspect, visibleH, camera.aspect);
    etching.mesh.position.z = base;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    draw();
  }

  function progress() {
    const r = track.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  }

  function draw() {
    etching.setProgress(Math.min(1, Math.max(0, (current - 0.12) / 0.66)));
    key.intensity = 260 - 175 * current; // the room dims as the words appear, until it matches the dark wall of the page
    pivot.rotation.y = current * TURNS * Math.PI * 2;
    pivot.rotation.z = 0.5 - current * 0.9;
    pivot.rotation.x = Math.sin(current * Math.PI) * 0.35;
    renderer.render(scene, camera);
  }

  function tick(now) {
    // Frame-rate cap from the settings (0 = unlimited): skip frames that come too early.
    if (settings.fps && now - last < 1000 / settings.fps - 1) { requestAnimationFrame(tick); return; }
    const dt = Math.min(0.1, (now - last) / 1000); // frame-rate independent easing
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
  new ResizeObserver(resize).observe(host);
  target = current = progress();
  resize();
  return { progress: () => target };
}
