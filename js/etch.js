// Words gouged into the drywall, letter by letter. Everything is drawn on canvases: a colour map (dark groove with a
// pale lower lip), a height map (the groove is sunk) and a faint cold glow, laid on a plane just in front of the wall.
import * as THREE from '../vendor/three.module.min.js';

const LINES = ['JUST PICK', 'IT UP'];
const W = 2048, H = 1024, MARGIN = 40, GAP = 14, BASE_SIZE = 330;
const font = (size) => `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// One letter, drawn rough: chipped edges and hairline scratches across it, so it looks gouged by hand, not printed.
function glyph(ch, rand, size) {
  const side = Math.ceil(size * 1.27), k = size / BASE_SIZE;
  const c = canvas(side, side), g = c.getContext('2d');
  g.font = font(size); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  const w = g.measureText(ch).width;
  g.save(); g.translate(20, size); g.rotate((rand() - 0.5) * 0.05); g.fillText(ch, 0, 0); g.restore();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 520; i++) { g.globalAlpha = 0.35 + rand() * 0.6; g.beginPath(); g.arc(20 + rand() * (w + 10), (60 + rand() * 290) * k, (0.8 + rand() * 2.8) * k, 0, 6.3); g.fill(); }
  g.globalAlpha = 0.85; g.lineWidth = 1.1;
  for (let i = 0; i < 14; i++) { const x = 20 + rand() * w, y = (60 + rand() * 280) * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 90 * k, y + (rand() - 0.5) * 90 * k); g.stroke(); }
  return { canvas: c, width: w };
}
function tinted(src, color, blur = 0) {
  const c = canvas(src.width + 40, src.height + 40), g = c.getContext('2d');
  if (blur && 'filter' in g) g.filter = `blur(${blur}px)`;
  g.drawImage(src, 20, 20);
  g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return c;
}

export function createEtching() {
  const rand = rng(77);
  const letters = [];
  // The font differs from device to device, so measure the widest line with the font actually in use and shrink the letters until it fits.
  const probe = canvas(10, 10).getContext('2d'); probe.font = font(BASE_SIZE);
  const lineWidth = (line) => [...line].reduce((sum, ch) => sum + probe.measureText(ch).width + (ch === ' ' ? 0 : GAP + 3), 0);
  const size = Math.floor(BASE_SIZE * Math.min(1, (W - 2 * MARGIN - 30) / Math.max(...LINES.map(lineWidth))));
  probe.font = font(size);
  const lineHeight = size * 1.15;
  LINES.forEach((line, li) => {
    const glyphs = [...line].map((ch) => (ch === ' ' ? { space: probe.measureText(' ').width } : glyph(ch, rand, size)));
    let x = MARGIN;
    for (const gl of glyphs) {
      if (gl.space !== undefined) { x += gl.space; continue; }
      const dy = (rand() - 0.5) * 12;  // letters sit a little crooked
      letters.push({ x, y: MARGIN + li * lineHeight + dy, groove: tinted(gl.canvas, 'rgba(22,17,12,.78)'), lip: tinted(gl.canvas, 'rgba(255,250,238,.2)'),
        sunk: tinted(gl.canvas, 'rgba(0,0,0,.95)', 3), glow: tinted(gl.canvas, '#fff') });
      x += gl.width + GAP + rand() * 6;
    }
  });

  const maps = { color: canvas(W, H), height: canvas(W, H), glow: canvas(W, H) };
  const tex = {};
  for (const k of Object.keys(maps)) { tex[k] = new THREE.CanvasTexture(maps[k]); tex[k].anisotropy = 8; }
  tex.color.colorSpace = THREE.SRGBColorSpace;
  const ctx = Object.fromEntries(Object.entries(maps).map(([k, c]) => [k, c.getContext('2d')]));

  const material = new THREE.MeshStandardMaterial({ map: tex.color, bumpMap: tex.height, bumpScale: 16, transparent: true, roughness: 0.95, metalness: 0,
    emissive: new THREE.Color(0x2f9d92), emissiveMap: tex.glow, emissiveIntensity: 0.035, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), material);
  mesh.receiveShadow = true;

  let lastStep = -1;
  // `f` runs from 0 (bare wall) to 1 (all letters cut). The letter being cut is revealed from left to right.
  function setProgress(f) {
    const step = Math.round(f * letters.length * 8);
    if (step === lastStep) return;
    lastStep = step;
    ctx.color.clearRect(0, 0, W, H); ctx.glow.clearRect(0, 0, W, H);
    ctx.height.fillStyle = 'rgb(140,140,140)'; ctx.height.fillRect(0, 0, W, H);
    ctx.glow.fillStyle = '#000'; ctx.glow.fillRect(0, 0, W, H);
    const amount = f * letters.length;
    letters.forEach((l, i) => {
      const part = Math.min(1, Math.max(0, amount - i));
      if (part <= 0) return;
      const wid = l.groove.width;
      const draw = (g, img, dx, dy) => { g.save(); g.beginPath(); g.rect(l.x - 20 + dx, 0, wid * part + 10, H); g.clip(); g.drawImage(img, l.x - 20 + dx, l.y - 20 + dy); g.restore(); };
      draw(ctx.height, l.sunk, 0, 0);
      draw(ctx.color, l.lip, 3, 4);
      draw(ctx.color, l.groove, 0, 0);
      draw(ctx.glow, l.glow, 0, 0);
    });
    for (const k of Object.keys(tex)) tex[k].needsUpdate = true;
  }
  setProgress(0);

  // Place the text on the wall: on the left of wide screens (where the title was), near the top of tall ones.
  function layout(visibleW, visibleH, aspect) {
    const width = Math.min(4.6, visibleW * (aspect > 1.1 ? 0.46 : 0.92));
    mesh.scale.set(width / 4.4, width / 4.4, 1);
    const wide = aspect > 1.1;
    mesh.position.set(wide ? -visibleW / 2 + width / 2 + visibleW * 0.07 : 0, wide ? 0.1 : visibleH * 0.2, 0);
  }
  return { mesh, setProgress, layout };
}
