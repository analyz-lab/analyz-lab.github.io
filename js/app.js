import { initFace } from './face.js';
import { initVaultUI } from './vault-ui.js';
import { initHammer } from './hammer.js';
import { initRanking } from './ranking.js';
import { initSettings } from './settings.js';
import { initOutro } from './outro.js';
import { initUpgrade } from './upgrade.js';
import { initWall } from './wall.js';
import { applyStatic, setLang } from './i18n.js';
import { initLegal } from './legal.js';
import { initPolish } from './polish.js';
import { initPaywall } from './paywall.js';

const $ = (id) => document.getElementById(id);

function switchTo(container, attr, value) {
  for (const b of container.querySelectorAll('button')) b.classList.toggle('active', b.dataset[attr] === value);
}

// Fade a freshly shown block in.
function enter(el) {
  el.classList.remove('enter');
  void el.offsetWidth; // restart the animation
  el.classList.add('enter');
}

function showMode(mode) {
  switchTo($('face-modes'), 'mode', mode);
  $('face').classList.toggle('vault-mode', mode === 'vault');
  $('mode-analyze').hidden = mode !== 'analyze';
  $('mode-vault').hidden = mode !== 'vault';
  $('mode-ranking').hidden = mode !== 'ranking';
  enter($(`mode-${mode}`));
}

applyStatic();
initSettings();
initLegal();
initPolish();
const paywall = initPaywall();
initUpgrade({ paywall });
$('lang').addEventListener('click', (e) => {
  const l = e.target.closest('button')?.dataset.lang;
  if (l) setLang(l);
});

let vaultUI = null;
const ranking = initRanking({ paywall });
const face = initFace({ onSave: (items) => vaultUI.save(items), onAnalyzed: (scores, canvas) => ranking.add(scores, canvas), paywall });
vaultUI = initVaultUI({ face, showAnalyze: () => showMode('analyze'), showVault: () => showMode('vault') });
vaultUI.show();
ranking.render();

$('face-modes').addEventListener('click', (e) => {
  const m = e.target.closest('button')?.dataset.mode;
  if (!m) return;
  showMode(m);
  if (m === 'vault') vaultUI.show();
});

// ---------- intro ----------
// The title fades out and the closing line fades in as the hammer spins; the brand button returns to the top.
const intro = $('intro');
const fade = () => {
  const r = intro.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  intro.style.setProperty('--p', p.toFixed(3));
};
addEventListener('scroll', fade, { passive: true });
addEventListener('resize', fade);
fade();
$('brand').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
initWall($('wall'));
initHammer({ track: intro, host: $('hammer') });
initOutro({ track: $('outro'), host: $('outro-scene') });
