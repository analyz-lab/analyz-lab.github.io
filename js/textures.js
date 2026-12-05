// Procedural textures drawn on canvases: drywall, rubber grip and brushed steel. Nothing is loaded from the network.
import * as THREE from '../vendor/three.module.min.js';

function rng(seed) { // small deterministic generator, so the wall looks the same on every visit
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function texture(c, srgb) {
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
function grain(ctx, w, h, amount, rand) { // per-pixel noise
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rand() - 0.5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

// Painted drywall: roller stipple, taped joints, screw dimples, scuffs, stains and a hairline crack.
// `mode` is 'color' for the paint or 'bump' for the height map (light = raised, dark = sunken).
function paintWall(ctx, S, mode, seed) {
  const rand = rng(seed);
  const color = mode === 'color';
  const pick = (c, bump) => (color ? c : bump);
  ctx.fillStyle = color ? '#cfc8ba' : '#808080';
  ctx.fillRect(0, 0, S, S);

  // Large, soft unevenness in the paint.
  for (let i = 0; i < 140; i++) {
    const x = rand() * S, y = rand() * S, r = 120 + rand() * 380, light = rand() > 0.5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color ? (light ? 'rgba(255,250,240,.07)' : 'rgba(90,80,65,.07)') : (light ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Roller stipple (orange-peel texture).
  for (let i = 0; i < 380000; i++) {
    const x = rand() * S, y = rand() * S, s = 0.8 + rand() * 1.6, light = rand() > 0.5;
    ctx.fillStyle = color ? (light ? 'rgba(255,252,244,.09)' : 'rgba(80,70,55,.07)') : (light ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)');
    ctx.beginPath(); ctx.arc(x, y, s, 0, 6.3); ctx.fill();
  }
  // Taped joints: a slightly raised, smoother, lighter band with feathered edges.
  const joint = (x, y, w, h) => {
    const horizontal = w > h;
    const g = horizontal ? ctx.createLinearGradient(0, y, 0, y + h) : ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.2, color ? 'rgba(255,252,246,.10)' : 'rgba(255,255,255,.14)');
    g.addColorStop(0.5, color ? 'rgba(255,252,246,.16)' : 'rgba(255,255,255,.2)');
    g.addColorStop(0.8, color ? 'rgba(255,252,246,.10)' : 'rgba(255,255,255,.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = pick('rgba(70,62,50,.14)', 'rgba(0,0,0,.25)'); ctx.lineWidth = 2;
    ctx.beginPath();
    if (horizontal) { ctx.moveTo(x, y + h * 0.5); ctx.lineTo(x + w, y + h * 0.5); } else { ctx.moveTo(x + w * 0.5, y); ctx.lineTo(x + w * 0.5, y + h); }
    ctx.stroke();
  };
  joint(0, S * 0.58, S, S * 0.12);
  joint(S * 0.33, 0, S * 0.07, S);
  // Screw dimples filled with compound.
  for (const sx of [0.1, 0.22, 0.46, 0.58, 0.7, 0.82, 0.94]) for (const sy of [0.12, 0.3, 0.45, 0.8, 0.92]) {
    const x = sx * S + (rand() - 0.5) * 10, y = sy * S + (rand() - 0.5) * 10;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 24);
    g.addColorStop(0, pick('rgba(95,86,70,.28)', 'rgba(0,0,0,.45)'));
    g.addColorStop(0.45, pick('rgba(255,252,246,.14)', 'rgba(255,255,255,.2)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 24, y - 24, 48, 48);
  }
  // Stains: water marks that run down from the top, and a few discoloured patches.
  for (let i = 0; i < 4; i++) {
    const x = rand() * S, y = rand() * S * 0.5, r = 160 + rand() * 220;
    const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
    g.addColorStop(0, pick('rgba(150,125,80,.10)', 'rgba(0,0,0,.04)')); g.addColorStop(0.8, pick('rgba(120,100,70,.06)', 'rgba(0,0,0,.02)')); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 7; i++) {
    const x = rand() * S, len = 200 + rand() * 600, w = 6 + rand() * 18;
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, pick('rgba(125,105,70,.12)', 'rgba(0,0,0,0)')); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(x, 0); ctx.fillStyle = g; ctx.fillRect(0, 0, w, len); ctx.restore();
  }
  // Scuffs and scrapes.
  for (let i = 0; i < 26; i++) {
    const x = rand() * S, y = rand() * S, len = 40 + rand() * 220, a = rand() * 6.3;
    ctx.strokeStyle = pick(rand() > 0.4 ? 'rgba(110,104,92,.16)' : 'rgba(245,242,232,.20)', rand() > 0.4 ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.25)');
    ctx.lineWidth = 1 + rand() * 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (rand() - 0.5) * 30, y + Math.sin(a) * len * 0.5 + (rand() - 0.5) * 30, x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  // Nail holes and chips.
  for (let i = 0; i < 16; i++) {
    const x = rand() * S, y = rand() * S, r = 2 + rand() * 4;
    ctx.fillStyle = pick('rgba(60,52,42,.55)', 'rgba(0,0,0,.7)'); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
    ctx.strokeStyle = pick('rgba(255,252,246,.3)', 'rgba(255,255,255,.35)'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r + 2.5, 0, 6.3); ctx.stroke();
  }
  // Hairline cracks along the joints.
  for (const [cx, cy, dir] of [[S * 0.36, S * 0.1, 1], [S * 0.1, S * 0.64, 0]]) {
    let x = cx, y = cy;
    ctx.strokeStyle = pick('rgba(55,48,38,.32)', 'rgba(0,0,0,.6)'); ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = 0; i < 70; i++) { if (dir) { y += 7 + rand() * 9; x += (rand() - 0.5) * 9; } else { x += 7 + rand() * 9; y += (rand() - 0.5) * 9; } ctx.lineTo(x, y); }
    ctx.stroke();
  }
  grain(ctx, S, S, color ? 10 : 22, rand);
}

export function drywall() {
  const S = 2048;
  const map = canvas(S, S), bump = canvas(S, S);
  paintWall(map.getContext('2d', { willReadFrequently: true }), S, 'color', 11);
  paintWall(bump.getContext('2d', { willReadFrequently: true }), S, 'bump', 11);
  return { map: texture(map, true), bumpMap: texture(bump, false) };
}

// Rubber grip: rows of round perforations. `bumpMap` sinks the holes, `map` darkens them.
export function grip() {
  const w = 512, h = 1024, rand = rng(21);
  const map = canvas(w, h), bump = canvas(w, h);
  const m = map.getContext('2d', { willReadFrequently: true }), b = bump.getContext('2d', { willReadFrequently: true });
  m.fillStyle = '#26282c'; m.fillRect(0, 0, w, h);
  b.fillStyle = '#9a9a9a'; b.fillRect(0, 0, w, h);
  const cols = 11, rows = 22;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c + (r % 2) * 0.5 + 0.5) * (w / cols), y = (r + 0.5) * (h / rows) * 0.94 + h * 0.03;
    const size = 7 + 4 * Math.sin(r / rows * Math.PI); // holes are largest in the middle of the grip
    m.fillStyle = '#070809'; m.beginPath(); m.ellipse(x, y, size, size * 0.8, 0, 0, 6.3); m.fill();
    b.fillStyle = '#050505'; b.beginPath(); b.ellipse(x, y, size, size * 0.8, 0, 0, 6.3); b.fill();
  }
  grain(m, w, h, 10, rand); grain(b, w, h, 14, rand);
  return { map: texture(map, true), bumpMap: texture(bump, false) };
}

// Machined steel: fine rings (the marks of a lathe) as a roughness variation.
export function steel() {
  const w = 256, h = 512, c = canvas(w, h), ctx = c.getContext('2d', { willReadFrequently: true }), rand = rng(9);
  for (let y = 0; y < h; y++) { const v = 140 + rand() * 90; ctx.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; ctx.fillRect(0, y, w, 1); }
  grain(ctx, w, h, 14, rand);
  return texture(c, false);
}
