import { initFace } from './face.js';
import { initVaultUI } from './vault-ui.js';
import { initAnatomy } from './anatomy.js';
import { applyStatic, setLang } from './i18n.js';

const $ = (id) => document.getElementById(id);

function switchTo(container, attr, value) {
  for (const b of container.querySelectorAll('button')) b.classList.toggle('active', b.dataset[attr] === value);
}

function showMode(mode) {
  switchTo($('face-modes'), 'mode', mode);
  $('mode-analyze').hidden = mode !== 'analyze';
  $('mode-vault').hidden = mode !== 'vault';
}

applyStatic();
$('lang').addEventListener('click', (e) => {
  const l = e.target.closest('button')?.dataset.lang;
  if (l) setLang(l);
});

let vaultUI = null;
const face = initFace({ onSave: (items) => vaultUI.save(items) });
vaultUI = initVaultUI({ face, showAnalyze: () => showMode('analyze'), showVault: () => showMode('vault') });
vaultUI.show();

$('face-modes').addEventListener('click', (e) => {
  const m = e.target.closest('button')?.dataset.mode;
  if (!m) return;
  showMode(m);
  if (m === 'vault') vaultUI.show();
});

let anatomy = null;
$('sections').addEventListener('click', (e) => {
  const s = e.target.closest('button')?.dataset.section;
  if (!s) return;
  switchTo($('sections'), 'section', s);
  $('face').hidden = s !== 'face';
  $('anatomy').hidden = s !== 'anatomy';
  if (s === 'anatomy' && !anatomy) anatomy = initAnatomy(); // build the 3D scene once it is visible
});
