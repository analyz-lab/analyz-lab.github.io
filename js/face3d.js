// Builds a 3D surface of the front of the face from FaceMesh landmarks, textured with the photo.
// Depth comes from the landmark z estimates of a single photo, so it is an approximation, and
// only the front of the face exists (there is no back of the head).
import { THREE } from './viewer.js';

export function buildFaceMesh(lms, photoCanvas) {
  const W = photoCanvas.width, H = photoCanvas.height;
  const pts = lms.slice(0, 468);
  const faceW = Math.abs(pts[234].x - pts[454].x) * W;
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;

  const positions = new Float32Array(pts.length * 3);
  const uvs = new Float32Array(pts.length * 2);
  const flat = new Float64Array(pts.length * 2);
  pts.forEach((p, i) => {
    positions[i * 3] = ((p.x - cx) * W) / faceW;
    positions[i * 3 + 1] = (-(p.y - cy) * H) / faceW;
    positions[i * 3 + 2] = (-(p.z - cz) * W) / faceW;
    uvs[i * 2] = p.x;
    uvs[i * 2 + 1] = 1 - p.y;
    flat[i * 2] = p.x * W;
    flat[i * 2 + 1] = p.y * H;
  });

  const index = meshTriangles().filter((t) => {
    const e = (a, b) => Math.hypot(flat[a * 2] - flat[b * 2], flat[a * 2 + 1] - flat[b * 2 + 1]);
    return Math.max(e(t[0], t[1]), e(t[1], t[2]), e(t[0], t[2])) <= faceW * 0.3;
  }).flat();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();

  const texture = new THREE.CanvasTexture(photoCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const skin = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 }));
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(geometry),
    new THREE.LineBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 0.8 }));
  wire.visible = false;

  const group = new THREE.Group();
  group.add(skin, wire);
  group.userData = { skin, wire, triangles: index.length / 3 };
  return group;
}

// MediaPipe publishes the face mesh as edges (FACEMESH_TESSELATION). Every triangle of the mesh is a
// set of three landmarks that are all connected to each other, so the faces are recovered as 3-cliques.
let cachedTriangles = null;
function meshTriangles() {
  if (cachedTriangles) return cachedTriangles;
  const edges = window.FACEMESH_TESSELATION;
  if (!edges) throw new Error('Face mesh connections are not loaded');
  const adj = new Map();
  const link = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
  for (const [a, b] of edges) { link(a, b); link(b, a); }
  const seen = new Set();
  const tris = [];
  for (const [x, y] of edges) {
    const lo = Math.min(x, y), hi = Math.max(x, y);
    for (const c of adj.get(lo)) {
      if (c > hi && adj.get(hi).has(c) && !seen.has(`${lo},${hi},${c}`)) { seen.add(`${lo},${hi},${c}`); tris.push([lo, hi, c]); }
    }
  }
  cachedTriangles = tris;
  return tris;
}
