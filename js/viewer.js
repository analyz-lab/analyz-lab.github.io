// Shared 3D viewer: drag to spin, double-click to toggle auto-spin, wheel to zoom.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

export class SpinView {
  constructor(container, { distance = 3.2, fov = 35, minFactor = 0.5 } = {}) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.classList.add('gl');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 50);
    this.camera.position.set(0, 0, distance);
    this.homeDistance = distance;
    this.minDistance = distance * minFactor;
    this.maxDistance = distance * 2;
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    this.autoSpin = false;
    this.dragging = false;
    this.goal = { y: 0, z: distance }; // where the camera is gliding to (smooth zoom and focus)

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2, 3, 4);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x88aaff, 0.6);
    rim.position.set(-3, 1, -3);
    this.scene.add(rim);

    const el = this.renderer.domElement;
    let lastX = 0, lastY = 0;
    el.addEventListener('pointerdown', (e) => {
      this.dragging = true; lastX = e.clientX; lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.pivot.rotation.y += (e.clientX - lastX) * 0.01;
      this.pivot.rotation.x = Math.max(-1.3, Math.min(1.3, this.pivot.rotation.x + (e.clientY - lastY) * 0.01));
      lastX = e.clientX; lastY = e.clientY;
    });
    const stop = () => { this.dragging = false; };
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
    el.addEventListener('dblclick', () => { this.autoSpin = !this.autoSpin; this.onSpinChange?.(this.autoSpin); });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const z = this.goal.z * (1 + Math.sign(e.deltaY) * 0.1);
      this.goal.z = Math.max(this.minDistance, Math.min(this.maxDistance, z));
    }, { passive: false });

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this.onFrame = null; // called every rendered frame with the seconds since the last one
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Glide so that the body height `y` (metres) is centred and the camera is `distance` away.
  focus(y, distance) {
    this.goal.y = -(y - 0.9);
    this.goal.z = Math.max(this.minDistance, Math.min(this.maxDistance, distance));
  }

  resetView() {
    this.pivot.rotation.set(0, 0, 0);
    this.goal.y = 0;
    this.goal.z = this.homeDistance;
    this.autoSpin = false;
    this.onSpinChange?.(false);
  }

  loop() {
    requestAnimationFrame(this.loop);
    const now = performance.now(), dt = (now - this.last) / 1000;
    this.last = now;
    if (this.container.offsetParent === null) return; // hidden tab: skip rendering
    this.onFrame?.(dt);
    if (this.autoSpin && !this.dragging) this.pivot.rotation.y += 0.008;
    this.camera.position.z += (this.goal.z - this.camera.position.z) * 0.14;
    this.pivot.position.y += (this.goal.y - this.pivot.position.y) * 0.14;
    this.renderer.render(this.scene, this.camera);
  }
}
