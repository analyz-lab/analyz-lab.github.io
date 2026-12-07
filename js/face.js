// Face analyzer screen: load photos, detect landmarks, show per-area measurements and the 3D face.
import { analyzeFront, analyzeProfile, TIERS, tierIndex, overall as overall_ } from './metrics.js';
import { TIPS, GENERAL_TIPS } from './tips.js';
import { isLowRes, upscaleBlob } from './upscale.js';
import { createOverlay } from './overlay.js';
import { initCompare } from './compare.js';
import { idealLandmarks, warpPhoto } from './morph.js';
import { AppError } from './errors.js';
import { countUp } from './polish.js';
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
  const size = { width: bmp.width, height: bmp.height };
  bmp.close();
  return { canvas: c, size };
}

const fmt = (m) => `${formatNumber(m.value, m.unit === 'ratio' ? 2 : 1)}${unitText(m.unit)}`;
// Colour bands: red (poor), yellow (middle), green (good), blue (excellent). Used by lines, markers, gauges, bars and rings.
export const band = (s) => (s >= 90 ? 'great' : s >= 70 ? 'good' : s >= 40 ? 'ok' : 'low');
const warningText = (w) => t(w.key, w.params);

export function initFace({ onSave, onAnalyzed, paywall }) {
  const ui = {
    status: $('status'), results: $('results'), tabs: $('face-tabs'), aspectView: $('aspect-view'),
    overlay: $('overlay'), info: $('aspect-info'), quality: $('quality'), save: $('save-btn'), saveMsg: $('save-msg'),
  };
  const state = { front: null, profile: null };
  const overlay = createOverlay(ui.overlay);
  const compare = initCompare();
  // "What if it were perfect" previews: the choice per tab, and finished previews by photo and measurements.
  const choice = {};
  const previews = new Map();
  let previewJob = 0;
  let shownKey = null;
  let tab = 'overview';
  let nextId = 1;
  // Messages are stored as functions so they can be re-translated when the language changes.
  let statusFn = () => '', statusClass = '', saveMsgFn = () => '';

  const setStatus = (fn, cls = '') => { statusFn = fn; statusClass = cls; renderStatus(); };
  const renderStatus = () => { ui.status.textContent = statusFn(); ui.status.className = `status ${statusClass}`; };

  // `rescan` is an upscaled version of a photo that was already analysed: it is not a new scan for the free trial.
  async function analyze(kind, blob, fromVault, rescan = false) {
    setStatus(() => t('status.analyzing'), 'busy');
    try {
      const metered = !fromVault && !rescan && kind === 'front';
      if (metered) await paywall.beforeScan();
      const { canvas, size } = await loadCanvas(blob);
      const lms = await detect(canvas);
      const result = kind === 'front' ? analyzeFront(lms, canvas.width, canvas.height) : analyzeProfile(lms, canvas.width, canvas.height);
      state[kind] = { id: nextId++, canvas, blob, size, lms, result, fromVault, saved: fromVault && !rescan };
      if (metered) paywall.countScan();
      if (kind === 'front' && !fromVault && !rescan) onAnalyzed(Object.fromEntries(Object.entries(result.aspects).map(([k, a]) => [k, a.score])), canvas);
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

  // Photos in low resolution are offered an upscale. The enlarged photo replaces the old one and is analysed again.
  async function upscale(kind) {
    const s = state[kind];
    setStatus(() => t('upscale.busy'), 'busy');
    try {
      const up = await upscaleBlob(s.blob);
      await analyze(kind, up.blob, s.fromVault, true);
      const warnings = state[kind].result.warnings.map(warningText).join(' ');
      setStatus(() => `${t('upscale.done', { w: up.width, h: up.height })} ${warnings}`.trim(), warnings ? 'warn' : '');
    } catch (e) {
      setStatus(() => errorText(e), 'error');
    }
  }

  function renderQuality() {
    ui.quality.replaceChildren();
    for (const kind of ['front', 'profile']) {
      const s = state[kind];
      if (!s || !isLowRes(s.size.width, s.size.height)) continue;
      const row = document.createElement('div');
      row.className = 'quality-row';
      const text = document.createElement('div');
      text.append(textEl('b', '', t('upscale.low', { photo: t(`photo.${kind}`), w: s.size.width, h: s.size.height })), textEl('span', 'muted fine', ` ${t('upscale.note')}`));
      const locked = !paywall.allows('upscale');
      const btn = textEl('button', 'upscale-btn', locked ? t('lock.btn', { plan: t(`plan.${paywall.planFor('upscale')}`) }) : t('upscale.btn'));
      btn.addEventListener('click', () => (locked ? paywall.open() : upscale(kind)));
      row.append(text, btn);
      ui.quality.append(row);
    }
    ui.quality.hidden = !ui.quality.children.length;
  }

  function render() {
    renderQuality();
    ui.tabs.setAttribute('role', 'tablist');
    for (const b of ui.tabs.querySelectorAll('button')) { b.classList.toggle('active', b.dataset.tab === tab); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(b.dataset.tab === tab)); }
    renderAspect();
  }

  function renderAspect() {
    const kind = tab === 'profile' ? 'profile' : (tab === 'overview' || tab === 'ascend') ? (state.front ? 'front' : 'profile') : 'front';
    const s = state[kind];
    ui.info.replaceChildren();
    previewJob++;
    compare.hide();
    if (!s) {
      overlay.clear(); shownKey = null;
      ui.info.append(textEl('p', 'muted', t(tab === 'profile' ? 'need.profile' : 'need.front')));
      return;
    }
    if (tab === 'overview') {
      for (const w of [state.front?.result.warnings, state.profile?.result.warnings].flat().filter(Boolean)) ui.info.append(textEl('div', 'warn-box', warningText(w)));
      const all = Object.entries({ ...state.front?.result.aspects, ...state.profile?.result.aspects });
      const { score: overall, limitedBy } = overall_(Object.fromEntries(all.map(([k, a]) => [k, a.score])));
      const hero = document.createElement('div');
      hero.className = 'overall';
      hero.append(ringEl(overall), textEl('div', 'overall-text', t('overview.overall')));
      ui.info.append(hero, ladderEl(overall));
      if (limitedBy) ui.info.append(textEl('div', 'warn-box', t('cap.note', { area: t(`a.${limitedBy}`) })));
      ui.info.append(textEl('p', 'muted fine', t('overview.hint')));
      const weakest = Object.entries(s.result.aspects).sort((a, b) => a[1].score - b[1].score)[0];
      ui.info.append(previewControls(kind, 'overview', [
        ['weakest', t('preview.weakest', { area: t(`a.${weakest[0]}`) }), weakest[1].metrics.map((m) => m.id)],
        ['perfect', t('preview.perfect'), s.result.metrics.map((m) => m.id)],
      ]));
      showOverlay(kind, 'overview');
      return;
    }
    if (tab === 'ascend') {
      if (paywall.allows('ascend')) renderAscend();
      else {
        const lock = textEl('div', 'warn-box', t('lock.text', { plan: t(`plan.${paywall.planFor('ascend')}`) }));
        const open = textEl('button', 'go-small', t('lock.btn', { plan: t(`plan.${paywall.planFor('ascend')}`) }));
        open.addEventListener('click', () => paywall.open());
        ui.info.append(lock, open);
      }
      showOverlay(kind, 'overview');
      return;
    }
    const aspect = s.result.aspects[tab];
    const head = document.createElement('div');
    head.className = 'aspect-score';
    head.append(textEl('span', '', t(`a.${tab}`)), tierChip(aspect.score), textEl('span', 'big', String(aspect.score)));
    ui.info.append(head, barEl(aspect.score));
    for (const w of s.result.warnings) ui.info.append(textEl('div', 'warn-box', warningText(w)));
    ui.info.append(previewControls(kind, tab, [
      ['all', t('preview.area', { area: t(`a.${tab}`) }), aspect.metrics.map((m) => m.id)],
      ...aspect.metrics.map((m) => [m.id, metricText(m).label, [m.id]]),
    ]));
    for (const [n, m] of aspect.metrics.entries()) {
      const text = metricText(m);
      const card = document.createElement('div');
      card.className = 'metric';
      const mh = document.createElement('div');
      mh.className = 'metric-head';
      const num = textEl('span', `num ${band(m.score)}`, String(n + 1));
      mh.append(num, textEl('span', 'metric-label', text.label), textEl('span', 'metric-val', fmt(m)));
      const ref = t('metric.ref', { lo: formatNumber(m.range[0], 2), hi: formatNumber(m.range[1], 2), unit: unitText(m.unit), score: m.score });
      card.append(mh, gaugeEl(m), textEl('div', 'metric-meta', ref), textEl('div', 'metric-meta', text.note));
      card.addEventListener('pointerenter', () => { card.classList.add('active'); overlay.highlight(m.id); });
      card.addEventListener('pointerleave', () => { card.classList.remove('active'); overlay.highlight(null); });
      ui.info.append(card);
    }
    showOverlay(kind, tab);
  }

  // Tips: weakest areas first, then the general ones that help every face.
  function renderAscend() {
    ui.info.append(textEl('p', 'muted', t('ascend.intro')), textEl('div', 'warn-box', t('ascend.adult')));
    const all = Object.entries({ ...state.front?.result.aspects, ...state.profile?.result.aspects }).sort((a, b) => a[1].score - b[1].score);
    for (const [key, aspect] of all) {
      const card = document.createElement('div');
      card.className = 'tip-card';
      const head = document.createElement('div');
      head.className = 'tip-head';
      head.append(textEl('span', `num ${band(aspect.score)}`, String(aspect.score)), textEl('strong', '', t(`a.${key}`)));
      card.append(head);
      if (aspect.score >= 90) card.append(textEl('p', 'muted', t('ascend.strong')));
      else {
        const list = document.createElement('ul');
        for (const id of TIPS[key]) list.append(textEl('li', '', t(id)));
        card.append(list);
      }
      ui.info.append(card);
    }
    const gen = document.createElement('div');
    gen.className = 'tip-card';
    const list = document.createElement('ul');
    for (const id of GENERAL_TIPS) list.append(textEl('li', '', t(id)));
    gen.append(textEl('div', 'tip-head', ''), list);
    gen.firstChild.append(textEl('strong', '', t('ascend.general')));
    ui.info.append(gen);
  }

  // Dropdown that picks what to make perfect; `options` are [value, label, metric ids].
  function previewControls(kind, area, options) {
    const box = document.createElement('div');
    box.className = 'preview-box';
    const label = textEl('label', 'preview-label', t('preview.title'));
    const select = document.createElement('select');
    select.id = 'preview-select';
    label.htmlFor = select.id;
    for (const [value, text] of [['', t('preview.off')], ...options]) {
      const o = document.createElement('option');
      o.value = value; o.textContent = text;
      select.append(o);
    }
    if (!options.some(([v]) => v === choice[area])) choice[area] = '';
    select.value = choice[area];
    const note = textEl('p', 'muted fine', t('preview.note'));
    note.hidden = !choice[area];
    select.addEventListener('change', () => {
      choice[area] = select.value;
      note.hidden = !select.value;
      runPreview(kind, area, options.find(([v]) => v === select.value)?.[2]);
    });
    box.append(label, select, note);
    queueMicrotask(() => runPreview(kind, area, options.find(([v]) => v === choice[area])?.[2]));
    return box;
  }

  async function runPreview(kind, area, ids) {
    const job = ++previewJob;
    if (!ids) { compare.hide(); return; }
    const s = state[kind];
    const key = `${s.id}:${ids.join(',')}`;
    if (!previews.has(key)) {
      compare.hide();
      setStatus(() => t('preview.busy', { pct: 0 }), 'busy');
      const lms = await idealLandmarks(s.lms, s.canvas.width, s.canvas.height, kind, ids, (f) => {
        if (job === previewJob) setStatus(() => t('preview.busy', { pct: Math.round(f * 100) }), 'busy');
      });
      const analyze = kind === 'front' ? analyzeFront : analyzeProfile;
      previews.set(key, { lms, canvas: warpPhoto(s.canvas, s.lms, lms), result: analyze(lms, s.canvas.width, s.canvas.height) });
      if (job === previewJob) setStatus(() => '', '');
    }
    if (job !== previewJob) return;
    const p = previews.get(key);
    compare.show({ ...overlayArgs(kind, area), source: p.canvas, lms: p.lms, cropLms: s.lms, metrics: area === 'overview' ? [] : p.result.aspects[area].metrics });
  }

  const overlayArgs = (kind, area) => {
    const s = state[kind];
    return { source: s.canvas, lms: s.lms, W: s.canvas.width, H: s.canvas.height, area, metrics: area === 'overview' ? [] : s.result.aspects[area].metrics, label: fmt, caption: (key, params) => t(`phase.${key}`, params), metricName: (m) => metricText(m).label };
  };

  function showOverlay(kind, area) {
    const s = state[kind];
    const key = `${s.id}:${area}`;
    const animate = key !== shownKey; // draw the lines in only when the photo or tab changed
    shownKey = key;
    overlay.show(overlayArgs(kind, area), { animate });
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
  document.addEventListener('planchange', () => { if (state.front || state.profile) render(); });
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
      refresh();
    },
    setSaveMessage: (fn) => { saveMsgFn = fn; ui.saveMsg.textContent = fn(); },
  };
}

// Ranking chip and ladder (see TIERS in metrics.js).
function tierChip(score) {
  const i = tierIndex(score);
  return textEl('span', `tier t-${i}`, t(`tier.${TIERS[i].key}`));
}
function ladderEl(score) {
  const box = document.createElement('div');
  box.className = 'ladder';
  const cur = tierIndex(score);
  const row = document.createElement('div');
  row.className = 'ladder-row';
  TIERS.forEach((tier, i) => row.append(textEl('span', `rung t-${i}${i === cur ? ' on' : ''}${i < cur ? ' passed' : ''}${tier.min === Infinity ? ' locked' : ''}`, t(`tier.${tier.key}`))));
  const more = document.createElement('details');
  more.className = 'muted fine';
  more.append(textEl('summary', '', t('tier.about')), textEl('p', '', t('tier.note')));
  box.append(textEl('div', 'ladder-title', `${t('tier.title')}: ${t(`tier.${TIERS[cur].key}`)}`), row, more);
  return box;
}

function textEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.textContent = text;
  return el;
}

// Range gauge: the green zone is the reference range, the marker is where this face lands.
function gaugeEl(m) {
  const [lo, hi] = m.range, span = hi - lo, from = lo - span * 0.8, to = hi + span * 0.8;
  const pct = (v) => Math.max(2, Math.min(98, ((v - from) / (to - from)) * 100));
  const g = document.createElement('div');
  g.className = `gauge ${band(m.score)}`;
  const zone = document.createElement('i'), mark = document.createElement('b');
  zone.className = 'zone'; mark.className = 'mark';
  zone.style.setProperty('--a', `${pct(lo)}%`); zone.style.setProperty('--b', `${pct(hi) - pct(lo)}%`);
  mark.style.setProperty('--at', `${pct(m.value)}%`);
  g.append(zone, mark);
  return g;
}

// Overall score ring.
function ringEl(score) {
  const NS = 'http://www.w3.org/2000/svg', r = 52, c = 2 * Math.PI * r;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('class', `ring ${band(score)}`);
  const mk = (cls, extra) => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', '60'); e.setAttribute('cy', '60'); e.setAttribute('r', String(r)); e.setAttribute('class', cls); for (const [k, v] of Object.entries(extra || {})) e.setAttribute(k, v); return e; };
  const arc = mk('arc', { 'stroke-dasharray': `${(c * score) / 100} ${c}`, transform: 'rotate(-90 60 60)' });
  const num = document.createElementNS(NS, 'text'); num.setAttribute('x', '60'); num.setAttribute('y', '66'); num.setAttribute('class', 'ring-num'); num.setAttribute('text-anchor', 'middle'); countUp(num, score);
  svg.append(mk('track'), arc, num);
  return svg;
}

function barEl(score) {
  const bar = document.createElement('div');
  bar.className = `bar ${band(score)}`;
  const i = document.createElement('i');
  i.style.setProperty('--p', String(score));
  bar.append(i);
  return bar;
}
