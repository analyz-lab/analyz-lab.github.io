// Draws the analysis on top of the photo: smooth feature outlines, the measured lines and angles
// (coloured by score), numbered markers, and a short draw-in animation.
import { ASPECTS } from './metrics.js';

const OUTLINES = {
  oval: { ids: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109], closed: true },
  jaw: { ids: [234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454], closed: false },
  rEye: { ids: [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], closed: true },
  lEye: { ids: [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382], closed: true },
  rBrow: { ids: [70, 63, 105, 66, 107, 55, 65, 52, 53, 46], closed: true },
  lBrow: { ids: [300, 293, 334, 296, 336, 285, 295, 282, 283, 276], closed: true },
  lips: { ids: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], closed: true },
  lipsIn: { ids: [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95], closed: true },
  noseBridge: { ids: [168, 6, 197, 195, 5, 4, 1], closed: false },
  noseBase: { ids: [129, 49, 48, 64, 98, 97, 2, 326, 327, 294, 278, 279, 358], closed: false },
};
const ALL = Object.keys(OUTLINES);
const AREA_OUTLINES = {
  overview: ALL, symmetry: ALL.filter((n) => n !== 'jaw'),
  proportions: ['oval', 'rBrow', 'lBrow', 'noseBridge', 'noseBase', 'lips'],
  eyes: ['rEye', 'lEye', 'rBrow', 'lBrow'], brows: ['rBrow', 'lBrow', 'rEye', 'lEye'],
  nose: ['noseBridge', 'noseBase'], mouth: ['lips', 'lipsIn'], jaw: ['jaw', 'lips'],
  profile: ['oval', 'noseBridge', 'noseBase', 'lips'],
};
const BAND = { good: '#4cd08a', ok: '#f2b84b', low: '#ef6b6b' };
const bandOf = (score) => (score >= 80 ? BAND.good : score >= 55 ? BAND.ok : BAND.low);
const ease = (t) => 1 - Math.pow(1 - t, 3);

export function createOverlay(canvas) {
  let job = 0;
  let current = null;

  // Curve through the points: quadratic segments between midpoints give a smooth line with no corners.
  function smoothPath(ctx, p, closed) {
    const n = p.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ctx.beginPath();
    if (closed) {
      const s = mid(p[n - 1], p[0]);
      ctx.moveTo(...s);
      for (let i = 0; i < n; i++) { const m = mid(p[i], p[(i + 1) % n]); ctx.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]); }
      ctx.closePath();
    } else {
      ctx.moveTo(...p[0]);
      for (let i = 1; i < n - 1; i++) { const m = mid(p[i], p[i + 1]); ctx.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]); }
      ctx.lineTo(...p[n - 1]);
    }
  }
  const pathLength = (p, closed) => {
    let L = 0;
    for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return closed ? L + Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) : L;
  };

  function paint(frac, activeId) {
    const { source, lms, W, H, area, metrics, label } = current;
    let x0 = 0, y0 = 0, x1 = W, y1 = H;
    {
      const focus = area === 'overview' ? OUTLINES.oval.ids : ASPECTS[area].focus;
      const pts = focus.map((i) => [lms[i].x * W, lms[i].y * H]);
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      const pad = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), W * 0.2) * (area === 'overview' ? 0.45 : 0.3);
      x0 = Math.max(0, Math.min(...xs) - pad); x1 = Math.min(W, Math.max(...xs) + pad);
      y0 = Math.max(0, Math.min(...ys) - pad); y1 = Math.min(H, Math.max(...ys) + pad);
    }
    const sw = x1 - x0, sh = y1 - y0, k = 1080 / sw, sc = 1080 / 720;
    canvas.width = 1080;
    canvas.height = Math.min(1350, Math.round(sh * k));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, x0, y0, sw, sh, 0, 0, canvas.width, canvas.height);
    const P = (i) => [(lms[i].x * W - x0) * k, (lms[i].y * H - y0) * k];

    // soft edge: the photo fades into the panel instead of ending in a hard border
    const vg = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.45, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.78);
    vg.addColorStop(0, 'rgba(14,20,28,0)');
    vg.addColorStop(1, 'rgba(14,20,28,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (area === 'overview' && window.FACEMESH_TESSELATION) {
      ctx.strokeStyle = `rgba(150,235,255,${0.14 * frac})`;
      ctx.lineWidth = 0.8 * sc;
      ctx.beginPath();
      for (const [a, b] of window.FACEMESH_TESSELATION) { ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); }
      ctx.stroke();
    }

    // feature outlines, drawn in along their length with a soft glow
    for (const name of AREA_OUTLINES[area]) {
      const { ids, closed } = OUTLINES[name];
      const p = ids.map(P), L = pathLength(p, closed);
      smoothPath(ctx, p, closed);
      ctx.save();
      ctx.setLineDash([L * frac + 0.01, L * 2]);
      ctx.shadowColor = 'rgba(53,224,192,0.85)'; ctx.shadowBlur = 9 * sc;
      ctx.strokeStyle = 'rgba(120,255,230,0.92)';
      ctx.lineWidth = 1.7 * sc;
      ctx.stroke();
      ctx.restore();
    }

    if (area === 'overview') return;
    // measured lines and angles
    const spots = [];
    metrics.forEach((m, idx) => {
      const on = m.id === activeId, color = bandOf(m.score), w = (on ? 4.2 : 2.6) * sc;
      const paintLine = (pts) => {
        const q = pts.map(P);
        const L = pathLength(q, false);
        for (const pass of [0, 1]) {
          ctx.save();
          ctx.beginPath(); ctx.moveTo(...q[0]); q.slice(1).forEach((z) => ctx.lineTo(...z));
          ctx.setLineDash([L * frac + 0.01, L * 2]);
          if (pass === 0) { ctx.strokeStyle = 'rgba(8,12,18,0.6)'; ctx.lineWidth = w + 3.2 * sc; } else { ctx.shadowColor = color; ctx.shadowBlur = on ? 14 * sc : 6 * sc; ctx.strokeStyle = color; ctx.lineWidth = w; }
          ctx.stroke();
          ctx.restore();
        }
      };
      for (const [a, b] of m.draw) { paintLine([a, b]); spots.push([P(a), color], [P(b), color]); }
      for (const [a, v, b] of m.angle || []) {
        paintLine([a, v, b]); spots.push([P(a), color], [P(v), color], [P(b), color]);
        const [vx, vy] = P(v), [ax, ay] = P(a), [bx, by] = P(b);
        let a0 = Math.atan2(ay - vy, ax - vx), a1 = Math.atan2(by - vy, bx - vx);
        let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        ctx.beginPath(); ctx.arc(vx, vy, 26 * sc, a0, a0 + d * frac, d < 0);
        ctx.strokeStyle = color; ctx.lineWidth = 2 * sc; ctx.stroke();
      }
      if (frac < 1) return;
      const anchor = m.draw.length ? [(P(m.draw[0][0])[0] + P(m.draw[0][1])[0]) / 2, (P(m.draw[0][0])[1] + P(m.draw[0][1])[1]) / 2] : P(m.angle[0][1]);
      spots.push({ at: anchor, n: idx + 1, color, text: on ? label(m) : null });
    });
    for (const s of spots) {
      if (!Array.isArray(s)) continue;
      const [[x, y], color] = s;
      ctx.beginPath(); ctx.arc(x, y, 3.4 * sc, 0, 7);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1.6 * sc; ctx.stroke();
    }
    // numbered markers (match the numbers on the cards); the active one also shows its value
    for (const s of spots) {
      if (Array.isArray(s)) continue;
      const [x, y] = s.at;
      ctx.font = `700 ${12.5 * sc}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const text = s.text ? `${s.n}  ${s.text}` : String(s.n);
      const w = Math.max(22 * sc, ctx.measureText(text).width + 14 * sc), h = 22 * sc;
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2 - 16 * sc, w, h, h / 2);
      ctx.fillStyle = s.color; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8 * sc; ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#0b1218'; ctx.fillText(text, x, y - 16 * sc + 1);
    }
  }

  function play() {
    const id = ++job;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(1, null); return; }
    const t0 = performance.now();
    const step = (now) => {
      if (id !== job) return;
      const f = Math.min(1, (now - t0) / 750);
      paint(ease(f), null);
      if (f < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  return {
    // Show a photo with the analysis. animate: draw the lines in; otherwise show them complete.
    show(args, { animate }) {
      current = args;
      if (animate) play(); else { job++; paint(1, null); }
    },
    highlight(activeId) { if (current) { job++; paint(1, activeId); } },
    clear() { job++; current = null; canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height); },
  };
}
