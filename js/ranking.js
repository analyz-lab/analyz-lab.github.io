// Ranking of every analysed front photo. Each analysis is saved automatically in this browser (localStorage):
// the area scores, a small thumbnail of the photo and a name you can change. Nothing is uploaded.
import { TIERS, tierIndex, overall } from './metrics.js';
import { t, getLang } from './i18n.js';

const KEY = 'face-ranking-v1', THUMB_SIDE = 200, NAME_MAX = 40;
const $ = (id) => document.getElementById(id);

const load = () => JSON.parse(localStorage.getItem(KEY) ?? '[]');
const store = (entries) => localStorage.setItem(KEY, JSON.stringify(entries));

function thumbnail(canvas) {
  const k = Math.min(1, THUMB_SIDE / Math.max(canvas.width, canvas.height));
  const small = document.createElement('canvas');
  small.width = Math.round(canvas.width * k); small.height = Math.round(canvas.height * k);
  small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
  return small.toDataURL('image/jpeg', 0.8);
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const tierChip = (score) => { const i = tierIndex(score); return el('span', `tier t-${i}`, t(`tier.${TIERS[i].key}`)); };

export function initRanking({ paywall }) {
  const open = new Set(); // ids of the entries whose menu is unfolded, so a rename does not fold them

  function row(e, i) {
    const item = el('details', 'rank-row');
    item.open = open.has(e.id);
    item.addEventListener('toggle', () => (item.open ? open.add(e.id) : open.delete(e.id)));

    const head = el('summary');
    head.append(
      el('span', 'rank-pos', `#${i + 1}`), el('strong', 'rank-score', String(e.score)), tierChip(e.score),
      el('span', 'rank-name', e.name || new Date(e.at).toLocaleString(getLang())),
    );

    const body = el('div', 'rank-body');
    if (e.photo) { const img = el('img', 'rank-photo'); img.src = e.photo; img.alt = ''; body.append(img); }
    const side = el('div', 'rank-side');
    side.append(el('p', 'muted fine', new Date(e.at).toLocaleString(getLang())));

    const rename = el('form', 'rank-rename');
    const input = el('input');
    input.type = 'text'; input.maxLength = NAME_MAX; input.value = e.name ?? ''; input.placeholder = t('ranking.name');
    input.setAttribute('aria-label', t('ranking.name'));
    rename.append(input, el('button', '', t('ranking.rename')));
    rename.addEventListener('submit', (ev) => {
      ev.preventDefault();
      store(load().map((o) => (o.id === e.id ? { ...o, name: input.value.trim() } : o)));
      render();
    });
    side.append(rename);

    if (e.aspects) {
      const list = el('ul', 'rank-aspects');
      for (const [key, score] of Object.entries(e.aspects).sort((a, b) => a[1] - b[1])) {
        const li = el('li');
        li.append(el('span', '', t(`a.${key}`)), el('strong', '', String(score)), tierChip(score));
        list.append(li);
      }
      side.append(list);
    } else side.append(el('p', 'muted fine', t('ranking.nodetails')));

    const del = el('button', 'danger', t('card.delete'));
    del.addEventListener('click', () => { store(load().filter((o) => o.id !== e.id)); render(); });
    side.append(del);
    body.append(side);
    item.append(head, body);
    return item;
  }

  function render() {
    const allowed = paywall.allows('ranking');
    $('ranking-lock').hidden = allowed;
    $('ranking-body').hidden = !allowed;
    if (!allowed) { $('ranking-lock-text').textContent = t('lock.text', { plan: t(`plan.${paywall.planFor('ranking')}`) }); return; }
    const entries = load().sort((a, b) => b.score - a.score || b.at.localeCompare(a.at));
    $('ranking-empty').hidden = entries.length > 0;
    $('ranking-clear').hidden = entries.length === 0;
    $('ranking-list').replaceChildren(...entries.map(row));
  }

  $('ranking-unlock').addEventListener('click', () => paywall.open());
  document.addEventListener('planchange', render);
  document.addEventListener('languagechange', render);
  $('ranking-clear').addEventListener('click', () => {
    if (!confirm(t('ranking.confirm'))) return;
    store([]);
    render();
  });

  return {
    render,
    // `aspectScores` maps aspect name to score for one front photo; `canvas` holds that photo.
    add(aspectScores, canvas) {
      const entry = { id: crypto.randomUUID(), at: new Date().toISOString(), name: '', score: overall(aspectScores).score, aspects: aspectScores, photo: thumbnail(canvas) };
      try {
        store([...load(), entry]);
        $('ranking-msg').textContent = '';
      } catch (err) {
        if (err.name !== 'QuotaExceededError') throw err;
        $('ranking-msg').textContent = t('ranking.full');
      }
      render();
    },
  };
}
