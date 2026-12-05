import { initFace } from './face.js';
import { initVaultUI } from './vault-ui.js';
import { initAnatomy } from './anatomy.js';
import { applyStatic, setLang } from './i18n.js';
import { initLegal } from './legal.js';
import { initPolish } from './polish.js';
import { initPaywall } from './paywall.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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
  enter($(mode === 'analyze' ? 'mode-analyze' : 'mode-vault'));
}

applyStatic();
initLegal();
initPolish();
const paywall = initPaywall();
$('lang').addEventListener('click', (e) => {
  const l = e.target.closest('button')?.dataset.lang;
  if (l) setLang(l);
});

let vaultUI = null;
const face = initFace({ onSave: (items) => vaultUI.save(items), paywall });
vaultUI = initVaultUI({ face, showAnalyze: () => showMode('analyze'), showVault: () => showMode('vault') });
vaultUI.show();

$('face-modes').addEventListener('click', (e) => {
  const m = e.target.closest('button')?.dataset.mode;
  if (!m) return;
  showMode(m);
  if (m === 'vault') vaultUI.show();
});

let anatomy = null;
function showSection(s) {
  switchTo($('sections'), 'section', s);
  $('face').hidden = s !== 'face';
  $('anatomy').hidden = s !== 'anatomy';
  enter($(s));
  if (s === 'anatomy' && !anatomy) anatomy = initAnatomy(); // build the 3D scene once it is visible
}
$('sections').addEventListener('click', (e) => {
  const s = e.target.closest('button')?.dataset.section;
  if (s) showSection(s);
});

// ---------- home page ----------
const home = $('home');
const wipe = $('wipe');
let busy = false;

// The glow and the orbs follow the pointer; the Analyze button leans towards it.
home.addEventListener('pointermove', (e) => {
  const r = home.getBoundingClientRect();
  home.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
  home.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  document.documentElement.style.setProperty('--px', String(((e.clientX / innerWidth) * 2 - 1).toFixed(3)));
  document.documentElement.style.setProperty('--py', String(((e.clientY / innerHeight) * 2 - 1).toFixed(3)));
  const b = $('go-analyze').getBoundingClientRect();
  const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy);
  const pull = d < 260 ? (1 - d / 260) * 0.22 : 0;
  $('go-analyze').style.setProperty('--bx', `${(dx * pull).toFixed(1)}px`);
  $('go-analyze').style.setProperty('--by', `${(dy * pull).toFixed(1)}px`);
});
home.addEventListener('pointerleave', () => {
  $('go-analyze').style.setProperty('--bx', '0px');
  $('go-analyze').style.setProperty('--by', '0px');
});

// A coloured circle grows from the clicked button, the page is swapped underneath it, then it fades away.
async function leaveHome(section, origin) {
  if (busy) return;
  busy = true;
  const r = origin.getBoundingClientRect();
  wipe.style.setProperty('--cx', `${r.left + r.width / 2}px`);
  wipe.style.setProperty('--cy', `${r.top + r.height / 2}px`);
  home.classList.add('leaving');
  void wipe.offsetWidth;
  wipe.classList.add('on');
  await wait(700);
  home.hidden = true;
  home.classList.remove('leaving');
  document.body.classList.remove('home');
  $('app').hidden = false;
  showSection(section);
  window.scrollTo(0, 0);
  wipe.classList.add('out');
  await wait(560);
  wipe.className = '';
  busy = false;
}

function goHome() {
  if (busy || !home.hidden) return;
  $('app').hidden = true;
  document.body.classList.add('home');
  home.hidden = false;
  window.scrollTo(0, 0);
}

$('go-analyze').addEventListener('click', () => { showMode('analyze'); leaveHome('face', $('go-analyze')); });
$('go-anatomy').addEventListener('click', () => leaveHome('anatomy', $('go-anatomy')));
$('brand').addEventListener('click', goHome);
