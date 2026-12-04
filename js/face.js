// Face analyzer screen: load photos, detect landmarks, show per-area measurements and the 3D face.
import { ASPECTS, analyzeFront, analyzeProfile } from './metrics.js';
import { buildFaceMesh } from './face3d.js';
import { SpinView } from './viewer.js';
import { AppError } from './errors.js';
import { t, metricText, unitText, formatNumber, errorText } from './i18n.js';

const MAX_SIDE = 1280;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const $ = (id) => document.getElementById(id);

let faceMesh = null;
let lastResults = null;

async function getFaceMesh() {
  if (faceMesh) return faceMesh;
  const fm = new window.FaceMesh({ locateFile: (f) => `vendor/${f}` });
  fm.setOptions({ maxNumFaces: 1, refineLandmarks: false, minDetectionConfidence: 0.5 });
  fm.onResults((r) => { lastResults = r; });
  await fm.initialize();
  faceMesh = fm;
  return fm;
}

async function detect(canvas) {
  const fm = await getFaceMesh();
  fm.reset(); // each photo is independent: never reuse tracking from the previous one
  lastResults = null;
  await fm.send({ image: canvas });
  const lms = lastResults?.multiFaceLandmarks?.[0];
  if (!lms) throw new AppError('no_face');
  return lms;
}

async function loadCanvas(blob) {
  if (blob.size > MAX_FILE_BYTES) throw new AppError('too_large');
  let bmp;
  try {
    bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    throw new AppError('unreadable');
  }
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

const fmt = (m) => `${formatNumber(m.value, m.unit === 'ratio' ? 2 : 1)}${unitText(m.unit)}`;
const band = (s) => (s >= 80 ? '' : s >= 55 ? 'ok' : 'low');
const warningText = (w) => t(w.key, w.params);

export function initFace({ onSave }) {
  const ui = {
    status: $('status'), results: $('results'), tabs: $('face-tabs'), aspectView: $('aspect-view'),
    meshView: $('mesh-view'), overlay: $('overlay'), info: $('aspect-info'), save: $('save-btn'), saveMsg: $('save-msg'),
    meshCanvas: $('mesh-canvas'), meshPhoto: $('mesh-photo'), meshWire: $('mesh-wire'),
  };
  const state = { front: null, profile: null };
  let tab = 'overview';
  let activeMetric = null;
  let nextId = 1;
  let meshView = null;
  let meshShownId = null;
  // Messages are stored as functions so they can be re-translated when the language changes.
  let statusFn = () => '', statusClass = '', saveMsgFn = () => '';

  const setStatus = (fn, cls = '') => { statusFn = fn; statusClass = cls; renderStatus(); };
  const renderStatus = () => { ui.status.textContent = statusFn(); ui.status.className = `status ${statusClass}`; };

  async function analyze(kind, blob, fromVault) {
    setStatus(() => t('status.analyzing'));
    try {
      const canvas = await loadCanvas(blob);
      const lms = await detect(canvas);
      const result = kind === 'front' ? analyzeFront(lms, canvas.width, canvas.height) : analyzeProfile(lms, canvas.width, canvas.height);
      state[kind] = { id: nextId++, canvas, lms, result, fromVault, saved: fromVault };
      setStatus(() => result.warnings.map(warningText).join(' '), result.warnings.length ? 'warn' : '');
      if (kind === 'front' && tab === 'profile' && !state.profile) tab = 'overview';
      refresh();
    } catch (e) {
      setStatus(() => errorText(e), 'error');
    }
  }

  // ---------- rendering ----------
  function refresh() {
    ui.results.hidden = !(state.front || state.profile);
    ui.save.disabled = ![state.front, state.profile].some((s) => s && !s.saved);
    render();
  }

  function render() {
    for (const b of ui.tabs.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === tab);
    const mesh = tab === 'mesh';
    ui.aspectView.hidden = mesh;
    ui.meshView.hidden = !mesh;
    if (mesh) renderMesh(); else renderAspect();
  }

  function renderAspect() {
    const kind = tab === 'profile' ? 'profile' : tab === 'overview' ? (state.front ? 'front' : 'profile') : 'front';
    const s = state[kind];
    ui.info.replaceChildren();
    if (!s) {
      clearCanvas();
      ui.info.append(textEl('p', 'muted', t(tab === 'profile' ? 'need.profile' : 'need.front')));
      return;
    }
    if (tab === 'overview') {
      for (const w of [state.front?.result.warnings, state.profile?.result.warnings].flat().filter(Boolean)) ui.info.append(textEl('div', 'warn-box', warningText(w)));
      for (const [key, a] of Object.entries({ ...state.front?.result.aspects, ...state.profile?.result.aspects })) {
        const row = document.createElement('div');
        row.className = 'overview-row clickable';
        const head = document.createElement('div');
        head.className = 'aspect-score';
        head.append(textEl('span', '', t(`a.${key}`)), textEl('span', 'big', String(a.score)));
        row.append(head, barEl(a.score));
        row.addEventListener('click', () => { tab = key; render(); });
        ui.info.append(row);
      }
      ui.info.append(textEl('p', 'muted fine', t('overview.hint')));
      drawOverlay(kind, 'overview');
      return;
    }
    const aspect = s.result.aspects[tab];
    const head = document.createElement('div');
    head.className = 'aspect-score';
    head.append(textEl('span', '', t(`a.${tab}`)), textEl('span', 'big', String(aspect.score)));
    ui.info.append(head, barEl(aspect.score));
    for (const w of s.result.warnings) ui.info.append(textEl('div', 'warn-box', warningText(w)));
    for (const m of aspect.metrics) {
      const text = metricText(m);
      const card = document.createElement('div');
      card.className = 'metric';
      const mh = document.createElement('div');
      mh.className = 'metric-head';
      mh.append(textEl('span', '', text.label), textEl('span', 'metric-val', fmt(m)));
      const ref = t('metric.ref', { lo: formatNumber(m.range[0], 2), hi: formatNumber(m.range[1], 2), unit: unitText(m.unit), score: m.score });
      card.append(mh, textEl('div', 'metric-meta', ref), textEl('div', 'metric-meta', text.note), barEl(m.score));
      card.addEventListener('pointerenter', () => { activeMetric = m.id; card.classList.add('active'); drawOverlay(kind, tab); });
      card.addEventListener('pointerleave', () => { activeMetric = null; card.classList.remove('active'); drawOverlay(kind, tab); });
      ui.info.append(card);
    }
    drawOverlay(kind, tab);
  }

  function clearCanvas() {
    const ctx = ui.overlay.getContext('2d');
    ctx.clearRect(0, 0, ui.overlay.width, ui.overlay.height);
  }

  function drawOverlay(kind, area) {
    const s = state[kind];
    const W = s.canvas.width, H = s.canvas.height;
    let x0 = 0, y0 = 0, x1 = W, y1 = H;
    if (area !== 'overview') {
      const pts = ASPECTS[area].focus.map((i) => [s.lms[i].x * W, s.lms[i].y * H]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const pad = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), W * 0.2) * 0.3;
      x0 = Math.max(0, Math.min(...xs) - pad); x1 = Math.min(W, Math.max(...xs) + pad);
      y0 = Math.max(0, Math.min(...ys) - pad); y1 = Math.min(H, Math.max(...ys) + pad);
    }
    const sw = x1 - x0, sh = y1 - y0, k = 720 / sw;
    const cv = ui.overlay;
    cv.width = 720;
    cv.height = Math.min(900, Math.round(sh * k));
    const ctx = cv.getContext('2d');
    ctx.drawImage(s.canvas, x0, y0, sw, sh, 0, 0, cv.width, cv.height);
    const P = (i) => [(s.lms[i].x * W - x0) * k, (s.lms[i].y * H - y0) * k];

    if (area === 'overview') {
      ctx.fillStyle = 'rgba(53,224,192,0.55)';
      for (let i = 0; i < 468; i++) { const [x, y] = P(i); ctx.fillRect(x - 1, y - 1, 2, 2); }
      return;
    }
    const aspect = s.result.aspects[area];
    ctx.lineCap = 'round';
    for (const m of aspect.metrics) {
      const on = m.id === activeMetric;
      ctx.strokeStyle = on ? '#f2b84b' : 'rgba(53,224,192,0.7)';
      ctx.lineWidth = on ? 4 : 2;
      for (const [a, b] of m.draw) { const [ax, ay] = P(a), [bx, by] = P(b); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
      for (const [a, v, b] of m.angle || []) {
        const [ax, ay] = P(a), [vx, vy] = P(v), [bx, by] = P(b);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(vx, vy); ctx.lineTo(bx, by); ctx.stroke();
      }
    }
    ctx.fillStyle = '#fff';
    for (const i of ASPECTS[area].focus) { const [x, y] = P(i); ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
  }

  function renderMesh() {
    const s = state.front;
    if (!s) { ui.meshCanvas.replaceChildren(); meshView = null; meshShownId = null; return; }
    if (!meshView) meshView = new SpinView(ui.meshCanvas, { distance: 3 });
    if (meshShownId !== s.id) {
      meshView.pivot.clear();
      const group = buildFaceMesh(s.lms, s.canvas);
      meshView.pivot.add(group);
      meshView.meshGroup = group;
      meshView.resetView();
      meshShownId = s.id;
    }
    applyMeshToggles();
  }

  function applyMeshToggles() {
    if (!meshView?.meshGroup) return;
    meshView.meshGroup.userData.skin.visible = ui.meshPhoto.checked;
    meshView.meshGroup.userData.wire.visible = ui.meshWire.checked;
  }

  // ---------- events ----------
  $('face-tabs').addEventListener('click', (e) => {
    const target = e.target.closest('button')?.dataset.tab;
    if (target) { tab = target; activeMetric = null; render(); }
  });
  for (const kind of ['front', 'profile']) {
    const input = $(`file-${kind}`);
    input.addEventListener('change', () => { const f = input.files[0]; if (f) analyze(kind, f, false); input.value = ''; });
  }
  ui.meshPhoto.addEventListener('change', applyMeshToggles);
  ui.meshWire.addEventListener('change', applyMeshToggles);
  $('mesh-reset').addEventListener('click', () => meshView?.resetView());
  document.addEventListener('languagechange', () => {
    renderStatus();
    ui.saveMsg.textContent = saveMsgFn();
    if (!ui.results.hidden) render();
  });
  ui.save.addEventListener('click', async () => {
    const items = [];
    for (const kind of ['front', 'profile']) {
      const s = state[kind];
      if (!s || s.saved) continue;
      const blob = await new Promise((r) => s.canvas.toBlob(r, 'image/jpeg', 0.9));
      const scores = Object.fromEntries(Object.entries(s.result.aspects).map(([k, a]) => [k, a.score]));
      items.push({ kind, blob, scores, markSaved: () => { s.saved = true; } });
    }
    const saved = await onSave(items);
    if (saved) { items.forEach((i) => i.markSaved()); refresh(); }
  });

  return {
    openFromVault: (kind, blob) => analyze(kind, blob, true),
    // Called when the vault locks: nothing decrypted may stay on screen.
    clearVaultDerived() {
      for (const kind of ['front', 'profile']) if (state[kind]?.fromVault) state[kind] = null;
      if (!state.profile && tab === 'profile') tab = 'overview';
      meshShownId = null;
      meshView?.pivot.clear();
      refresh();
    },
    setSaveMessage: (fn) => { saveMsgFn = fn; ui.saveMsg.textContent = fn(); },
  };
}

function textEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.textContent = text;
  return el;
}

function barEl(score) {
  const bar = document.createElement('div');
  bar.className = `bar ${band(score)}`;
  const i = document.createElement('i');
  i.style.setProperty('--p', String(score));
  bar.append(i);
  return bar;
}
