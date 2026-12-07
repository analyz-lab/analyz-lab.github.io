// Ranking of every analysed front photo. Each analysis is saved automatically in this browser (localStorage).
// Only scores are stored, never the photo.
import { TIERS, tierIndex, overall } from './metrics.js';
import { t, getLang } from './i18n.js';

const KEY = 'face-ranking-v1';
const $ = (id) => document.getElementById(id);

const load = () => JSON.parse(localStorage.getItem(KEY) ?? '[]');
const store = (entries) => localStorage.setItem(KEY, JSON.stringify(entries));

export function initRanking({ paywall }) {
  function render() {
    const allowed = paywall.allows('ranking');
    $('ranking-lock').hidden = allowed;
    $('ranking-body').hidden = !allowed;
    if (!allowed) { $('ranking-lock-text').textContent = t('lock.text', { plan: t(`plan.${paywall.planFor('ranking')}`) }); return; }
    const entries = load().sort((a, b) => b.score - a.score || b.at.localeCompare(a.at));
    $('ranking-empty').hidden = entries.length > 0;
    $('ranking-clear').hidden = entries.length === 0;
    $('ranking-list').replaceChildren(...entries.map((e, i) => {
      const row = document.createElement('li');
      row.className = 'rank-row';
      const pos = document.createElement('span');
      pos.className = 'rank-pos';
      pos.textContent = `#${i + 1}`;
      const score = document.createElement('strong');
      score.className = 'rank-score';
      score.textContent = e.score;
      const tier = document.createElement('span');
      const ti = tierIndex(e.score);
      tier.className = `tier t-${ti}`;
      tier.textContent = t(`tier.${TIERS[ti].key}`);
      const date = document.createElement('span');
      date.className = 'muted';
      date.textContent = new Date(e.at).toLocaleString(getLang());
      const del = document.createElement('button');
      del.className = 'danger';
      del.textContent = t('card.delete');
      del.addEventListener('click', () => { store(load().filter((o) => o.id !== e.id)); render(); });
      row.append(pos, score, tier, date, del);
      return row;
    }));
  }

  $('ranking-unlock').addEventListener('click', () => paywall.open());
  document.addEventListener('planchange', render);
  $('ranking-clear').addEventListener('click', () => {
    if (!confirm(t('ranking.confirm'))) return;
    store([]);
    render();
  });

  return {
    render,
    // `aspectScores` maps aspect name to score for one front photo.
    add(aspectScores) {
      store([...load(), { id: crypto.randomUUID(), at: new Date().toISOString(), score: overall(aspectScores).score }]);
      render();
    },
  };
}
