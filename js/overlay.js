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
const BAND = { great: '#5ab0ff', good: '#4cd08a', ok: '#f2b84b', low: '#ef6b6b' };
const bandOf = (score) => (score >= 90 ? BAND.great : score >= 70 ? BAND.good : score >= 40 ? BAND.ok : BAND.low);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);

// Timeline (ms): a scan sweep, then the feature outlines one after another, then each measurement on its own.
const SCAN_MS = 1500, OUTLINE_GAP = 320, OUTLINE_MS = 1300, METRIC_GAP = 900, METRIC_MS = 1000, TAIL_MS = 500;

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
  // Point at a fraction of the way along a polyline (the glowing tip of a line being drawn).
  function along(q, f) {
    const total = pathLength(q, false);
    let d = total * f;
    for (let i = 1; i < q.length; i++) {
      const seg = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      if (d <= seg || i === q.length - 1) { const u = seg ? Math.min(1, d / seg) : 0; return [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * u, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * u]; }
      d -= seg;
    }
    return q[q.length - 1];
  }

  const names = () => AREA_OUTLINES[current.area];
  const outlinesEnd = () => SCAN_MS + (names().length - 1) * OUTLINE_GAP + OUTLINE_MS;
  const metricStart = (j) => outlinesEnd() - 400 + j * METRIC_GAP;
  const total = () => (current.metrics.length ? metricStart(current.metrics.length - 1) + METRIC_MS : outlinesEnd()) + TAIL_MS;

  // clock: milliseconds since the start; Infinity shows everything finished.
  function paint(clock, activeId) {
    const { source, lms, W, H, area, metrics, label } = current;
    const focus = area === 'overview' ? OUTLINES.oval.ids : ASPECTS[area].focus;
    const crop = current.cropLms ?? lms; // the "after" view is cut out exactly like the photo it is compared with
    const fp = focus.map((i) => [crop[i].x * W, crop[i].y * H]);
    const xs = fp.map((q) => q[0]), ys = fp.map((q) => q[1]);
    const pad = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), W * 0.2) * (area === 'overview' ? 0.45 : 0.3);
    const x0 = Math.max(0, Math.min(...xs) - pad), x1 = Math.min(W, Math.max(...xs) + pad);
    const y0 = Math.max(0, Math.min(...ys) - pad), y1 = Math.min(H, Math.max(...ys) + pad);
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

    // scan sweep at the start: a soft band moves down the photo
    if (clock < SCAN_MS) {
      const y = canvas.height * ease(clock / SCAN_MS);
      const g = ctx.createLinearGradient(0, y - 90 * sc, 0, y + 6 * sc);
      g.addColorStop(0, 'rgba(53,224,192,0)'); g.addColorStop(1, 'rgba(53,224,192,0.32)');
      ctx.fillStyle = g; ctx.fillRect(0, y - 90 * sc, canvas.width, 96 * sc);
      ctx.fillStyle = 'rgba(160,255,238,0.9)'; ctx.fillRect(0, y, canvas.width, 1.6 * sc);
    }

    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the face points appear as the scan line passes them, then settle into a faint net
    if (clock < SCAN_MS + 1400) {
      const sweepY = clock < SCAN_MS ? canvas.height * ease(clock / SCAN_MS) : canvas.height;
      const fade = clock < SCAN_MS ? 1 : 1 - (clock - SCAN_MS) / 1400;
      ctx.fillStyle = `rgba(150,245,255,${0.85 * fade})`;
      for (let i = 0; i < 468; i++) {
        const [px, py] = P(i);
        if (py > sweepY || px < 0 || py < 0 || px > canvas.width || py > canvas.height) continue;
        ctx.beginPath(); ctx.arc(px, py, 1.7 * sc, 0, 7); ctx.fill();
      }
    }
    if (area === 'overview' && window.FACEMESH_TESSELATION) {
      ctx.strokeStyle = `rgba(150,235,255,${0.12 * clamp01((clock - SCAN_MS) / 2200)})`;
      ctx.lineWidth = 0.7 * sc;
      ctx.beginPath();
      for (const [a, b] of window.FACEMESH_TESSELATION) { ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); }
      ctx.stroke();
    }

    // feature outlines: one after another, thin with a very small soft glow
    const focusMode = metrics.length > 0;
    names().forEach((name, i) => {
      const f = ease(clamp01((clock - SCAN_MS - i * OUTLINE_GAP) / OUTLINE_MS));
      if (f <= 0) return;
      const { ids, closed } = OUTLINES[name];
      const p = ids.map(P), L = pathLength(p, closed);
      smoothPath(ctx, p, closed);
      ctx.save();
      ctx.setLineDash([L * f + 0.01, L * 2]);
      ctx.shadowColor = 'rgba(53,224,192,0.55)'; ctx.shadowBlur = 3 * sc;
      ctx.strokeStyle = focusMode ? 'rgba(130,255,235,0.55)' : 'rgba(130,255,235,0.9)';
      ctx.lineWidth = 1.3 * sc;
      ctx.stroke();
      ctx.restore();
    });
    if (area !== 'overview') paintMetrics(ctx, clock, activeId, P, sc);
    paintCaption(ctx, clock, sc);
  }

  // What the analysis is doing right now, as a small caption with step dots at the bottom of the photo.
  function paintCaption(ctx, clock, sc) {
    if (!Number.isFinite(clock) || !current.caption) return;
    const { metrics } = current;
    const steps = ['scan', 'outline', ...(metrics.length ? ['measure'] : []), 'score'];
    let key = 'score', params = {};
    if (clock < SCAN_MS) key = 'scan';
    else if (clock < outlinesEnd()) { key = 'outline'; params = { i: Math.min(names().length, Math.floor((clock - SCAN_MS) / OUTLINE_GAP) + 1), n: names().length }; }
    else if (metrics.length && clock < metricStart(metrics.length - 1) + METRIC_MS) {
      key = 'measure';
      let j = 0; metrics.forEach((_, idx) => { if (clock >= metricStart(idx)) j = idx; });
      params = { name: current.metricName(metrics[j]) };
    }
    const n = steps.length, i = steps.indexOf(key) + 1;
    const text = current.caption(key, { ...params, i: params.i ?? i, n: params.n ?? n }), stepText = current.caption('step', { i, n });
    ctx.save();
    ctx.font = `600 ${14 * sc}px system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const pad = 12 * sc, h = 46 * sc, w = Math.min(canvas.width - 24 * sc, Math.max(ctx.measureText(text).width, ctx.measureText(stepText).width) + pad * 2 + n * 12 * sc);
    const x = 12 * sc, y = canvas.height - h - 12 * sc;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12 * sc); ctx.fillStyle = 'rgba(8,14,22,0.78)'; ctx.fill();
    ctx.fillStyle = '#e8f6ff'; ctx.fillText(text, x + pad, y + h * 0.35, w - pad * 2);
    ctx.font = `500 ${11.5 * sc}px system-ui, sans-serif`; ctx.fillStyle = 'rgba(160,255,238,0.85)'; ctx.fillText(stepText, x + pad, y + h * 0.72, w - pad * 2);
    for (let d = 0; d < n; d++) { ctx.beginPath(); ctx.arc(x + w - pad - (n - 1 - d) * 12 * sc, y + h / 2, 3.4 * sc, 0, 7); ctx.fillStyle = d < i ? '#35e0c0' : 'rgba(150,170,190,0.45)'; ctx.fill(); }
    ctx.restore();
  }

  function paintMetrics(ctx, clock, activeId, P, sc) {
    const { metrics, label } = current;
    // measured lines, one measurement at a time; with a hovered one, the others fade back
    const badges = [];
    metrics.forEach((m, idx) => {
      const f = ease(clamp01((clock - metricStart(idx)) / METRIC_MS));
      if (f <= 0) return;
      const on = m.id === activeId, dim = activeId && !on;
      const color = bandOf(m.score), w = (on ? 3 : 1.9) * sc;
      const paintLine = (pts) => {
        const q = pts.map(P);
        const L = pathLength(q, false);
        ctx.save();
        ctx.globalAlpha = dim ? 0.22 : 1;
        ctx.beginPath(); ctx.moveTo(...q[0]); q.slice(1).forEach((z) => ctx.lineTo(...z));
        ctx.setLineDash([L * f + 0.01, L * 2]);
        ctx.shadowColor = color; ctx.shadowBlur = 3.5 * sc;
        ctx.strokeStyle = color; ctx.lineWidth = w;
        ctx.stroke();
        ctx.restore();
        if (f < 1) { // glowing tip of the line being drawn
          const [tx, ty] = along(q, f);
          ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 8 * sc; ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(tx, ty, 3.2 * sc, 0, 7); ctx.fill(); ctx.restore();
        }
      };
      const dot = (pt) => {
        if (f < 1) return;
        ctx.save(); ctx.globalAlpha = dim ? 0.3 : 1; ctx.beginPath(); ctx.arc(pt[0], pt[1], 2.8 * sc, 0, 7);
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1.4 * sc; ctx.stroke(); ctx.restore();
      };
      for (const [a, b] of m.draw) { paintLine([a, b]); dot(P(a)); dot(P(b)); }
      for (const [a, v, b] of m.angle || []) {
        paintLine([a, v, b]); dot(P(a)); dot(P(v)); dot(P(b));
        const [vx, vy] = P(v), [ax, ay] = P(a), [bx, by] = P(b);
        const a0 = Math.atan2(ay - vy, ax - vx);
        let d = Math.atan2(by - vy, bx - vx) - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        ctx.save(); ctx.globalAlpha = dim ? 0.22 : 1; ctx.beginPath(); ctx.arc(vx, vy, 22 * sc, a0, a0 + d * f, d < 0);
        ctx.strokeStyle = color; ctx.lineWidth = 1.6 * sc; ctx.stroke(); ctx.restore();
      }
      if (f < 1) return;
      const first = m.draw[0];
      const [ax, ay] = first ? [(P(first[0])[0] + P(first[1])[0]) / 2, (P(first[0])[1] + P(first[1])[1]) / 2] : P(m.angle[0][1]);
      badges.push({ x: ax, y: ay - 16 * sc, n: idx + 1, color, dim, text: on ? label(m) : null });
    });

    // numbered markers (match the cards); the active one also shows its value. Pushed apart so none overlap.
    ctx.font = `700 ${12 * sc}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const h = 21 * sc;
    for (const b of badges) b.w = Math.max(21 * sc, ctx.measureText(b.text ? `${b.n}  ${b.text}` : String(b.n)).width + 14 * sc);
    badges.sort((a, b) => a.y - b.y || a.x - b.x);
    badges.forEach((b, i) => {
      for (let pass = 0; pass < 8; pass++) {
        const hit = badges.slice(0, i).find((o) => Math.abs(o.x - b.x) < (o.w + b.w) / 2 + 3 * sc && Math.abs(o.y - b.y) < h + 3 * sc);
        if (!hit) break;
        b.x = hit.x + (hit.w + b.w) / 2 + 3 * sc; // spread sideways along the line instead of stacking over it
      }
    });
    for (const b of badges) {
      ctx.save(); ctx.globalAlpha = b.dim ? 0.35 : 1;
      ctx.beginPath(); ctx.roundRect(b.x - b.w / 2, b.y - h / 2, b.w, h, h / 2);
      ctx.fillStyle = b.color; ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 6 * sc; ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#0b1218'; ctx.fillText(b.text ? `${b.n}  ${b.text}` : String(b.n), b.x, b.y + 1);
      ctx.restore();
    }
  }

  function play() {
    const id = ++job;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(Infinity, null); return; }
    const t0 = performance.now(), end = total();
    const step = (now) => {
      if (id !== job) return;
      const clock = now - t0;
      paint(clock >= end ? Infinity : clock, null);
      if (clock < end) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  return {
    // Show a photo with the analysis. animate: draw the lines in one by one; otherwise show them complete.
    show(args, { animate }) {
      current = args;
      if (animate) play(); else { job++; paint(Infinity, null); }
    },
    highlight(activeId) { if (current) { job++; paint(Infinity, activeId); } },
    clear() { job++; current = null; canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height); },
  };
}
