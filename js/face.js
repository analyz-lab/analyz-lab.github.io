// Face analyzer screen: load photos, detect landmarks, show per-area measurements and the 3D face.
import { analyzeFront, analyzeProfile } from './metrics.js';
import { createOverlay } from './overlay.js';
import { buildFaceMesh } from './face3d.js';
import { SpinView } from './viewer.js';
import { AppError } from './errors.js';
import { t, metricText, unitText, formatNumber, errorText } from './i18n.js';

// Every photo is analysed at the same working size (long side), so the measurements do not depend on
// the resolution the photo was taken at.
const WORK_SIDE = 1024;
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

async function detectOnce(canvas) {
  const fm = await getFaceMesh();
  fm.reset(); // each pass is independent: never reuse tracking from the previous one
  lastResults = null;
  await fm.send({ image: canvas });
  const lms = lastResults?.multiFaceLandmarks?.[0];
  if (!lms) throw new AppError('no_face');
  return lms;
}

// The landmark model is slightly sensitive to how the face is framed in the photo. To make the result the
// same for the same face whatever the framing or resolution, the face is found first, then cut out into
// squares of fixed framing (face box x 1.7, 1.9 and 2.1, 768 px each) and measured in each. The three sets of
// landmarks are mapped back to the photo and averaged, which also averages out the model's small jitter.
const FRAME = 768, FRAME_SCALES = [1.7, 1.9, 2.1];
async function detect(canvas) {
  const W = canvas.width, H = canvas.height;
  const rough = await detectOnce(canvas);
  const xs = rough.map((p) => p.x * W), ys = rough.map((p) => p.y * H);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const box = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const crop = document.createElement('canvas');
  crop.width = crop.height = FRAME;
  const g = crop.getContext('2d');
  g.imageSmoothingQuality = 'high';
  const sum = rough.map(() => ({ x: 0, y: 0, z: 0 }));
  for (const k of FRAME_SCALES) {
    const size = box * k;
    g.fillStyle = '#808080';
    g.fillRect(0, 0, FRAME, FRAME);
    g.drawImage(canvas, cx - size / 2, cy - size / 2, size, size, 0, 0, FRAME, FRAME);
    const framed = await detectOnce(crop);
    framed.forEach((p, i) => {
      sum[i].x += (cx - size / 2 + p.x * size) / W;
      sum[i].y += (cy - size / 2 + p.y * size) / H;
      sum[i].z += (p.z * size) / W;
    });
  }
  return sum.map((p) => ({ x: p.x / FRAME_SCALES.length, y: p.y / FRAME_SCALES.length, z: p.z / FRAME_SCALES.length }));
}

async function loadCanvas(blob) {
  if (blob.size > MAX_FILE_BYTES) throw new AppError('too_large');
  let bmp;
  try {
    bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    throw new AppError('unreadable');
  }
  const k = WORK_SIDE / Math.max(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, c.width, c.height);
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
    meshCanvas: $('mesh-canvas'), meshPhoto: $('mesh-photo'), meshWire: $('mesh-wire'), meshHair: $('mesh-hair'), meshNerves: $('mesh-nerves'),
  };
  const state = { front: null, profile: null };
  const overlay = createOverlay(ui.overlay);
  let shownKey = null;
  let tab = 'overview';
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
      ui.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      overlay.clear(); shownKey = null;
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
      showOverlay(kind, 'overview');
      return;
    }
    const aspect = s.result.aspects[tab];
    const head = document.createElement('div');
    head.className = 'aspect-score';
    head.append(textEl('span', '', t(`a.${tab}`)), textEl('span', 'big', String(aspect.score)));
    ui.info.append(head, barEl(aspect.score));
    for (const w of s.result.warnings) ui.info.append(textEl('div', 'warn-box', warningText(w)));
    for (const [n, m] of aspect.metrics.entries()) {
      const text = metricText(m);
      const card = document.createElement('div');
      card.className = 'metric';
      const mh = document.createElement('div');
      mh.className = 'metric-head';
      const num = textEl('span', `num ${band(m.score) || 'good'}`, String(n + 1));
      mh.append(num, textEl('span', 'metric-label', text.label), textEl('span', 'metric-val', fmt(m)));
      const ref = t('metric.ref', { lo: formatNumber(m.range[0], 2), hi: formatNumber(m.range[1], 2), unit: unitText(m.unit), score: m.score });
      card.append(mh, textEl('div', 'metric-meta', ref), textEl('div', 'metric-meta', text.note), barEl(m.score));
      card.addEventListener('pointerenter', () => { card.classList.add('active'); overlay.highlight(m.id); });
      card.addEventListener('pointerleave', () => { card.classList.remove('active'); overlay.highlight(null); });
      ui.info.append(card);
    }
    showOverlay(kind, tab);
  }

  function showOverlay(kind, area) {
    const s = state[kind];
    const key = `${s.id}:${area}`;
    const animate = key !== shownKey; // draw the lines in only when the photo or tab changed
    shownKey = key;
    overlay.show({ source: s.canvas, lms: s.lms, W: s.canvas.width, H: s.canvas.height, area, metrics: area === 'overview' ? [] : s.result.aspects[area].metrics, label: fmt }, { animate });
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
    const head = meshView.meshGroup.userData;
    head.setPhoto(ui.meshPhoto.checked);
    head.wire.visible = ui.meshWire.checked;
    head.hair.visible = ui.meshHair.checked;
    head.setNerves(ui.meshNerves.checked);
  }

  // ---------- events ----------
  $('face-tabs').addEventListener('click', (e) => {
    const target = e.target.closest('button')?.dataset.tab;
    if (target) { tab = target; render(); }
  });
  for (const kind of ['front', 'profile']) {
    const input = $(`file-${kind}`);
    input.addEventListener('change', () => { const f = input.files[0]; if (f) analyze(kind, f, false); input.value = ''; });
  }
  for (const box of [ui.meshPhoto, ui.meshWire, ui.meshHair, ui.meshNerves]) box.addEventListener('change', applyMeshToggles);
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
