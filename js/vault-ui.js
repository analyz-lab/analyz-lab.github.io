// Private photos screen: create / unlock the vault, list saved photos, back up, erase.
import { Vault } from './vault.js';
import { AppError } from './errors.js';
import { t, errorText, getLang } from './i18n.js';
import { TIERS, tierIndex, overallScore } from './metrics.js';

const $ = (id) => document.getElementById(id);
const IDLE_MS = 5 * 60 * 1000;
const HIDDEN_MS = 60 * 1000;
const AREA_KEYS = ['symmetry', 'proportions', 'eyes', 'brows', 'nose', 'mouth', 'jaw', 'profile'];

export function initVaultUI({ face, showAnalyze, showVault }) {
  // "Show passphrase" checkboxes switch the listed fields between hidden and visible text.
  document.querySelectorAll('[data-show-pass]').forEach((box) => box.addEventListener('change', () => {
    box.dataset.showPass.split(',').forEach((id) => { $(id).type = box.checked ? 'text' : 'password'; });
  }));
  // Messages are stored as functions so they can be re-translated when the language changes.
  let msgFn = () => '', msgClass = '';
  const setMsg = (fn, cls = '') => { msgFn = fn; msgClass = cls; renderMsg(); };
  const renderMsg = () => { $('vault-msg').textContent = msgFn(); $('vault-msg').className = `status ${msgClass}`; };
  const badge = $('vault-badge');
  let urls = [];
  let timer = null;

  function renderBadge() {
    badge.textContent = t(Vault.unlocked ? 'badge.open' : 'badge.locked');
    badge.classList.toggle('open', Vault.unlocked);
  }

  async function show() {
    const exists = await Vault.exists();
    $('vault-setup').hidden = exists;
    $('vault-locked').hidden = !exists || Vault.unlocked;
    $('vault-open').hidden = !Vault.unlocked;
    renderBadge();
    if (Vault.unlocked) await renderList();
  }

  function armTimer(ms) {
    clearTimeout(timer);
    if (Vault.unlocked) timer = setTimeout(lock, ms);
  }

  function lock() {
    Vault.lock();
    clearTimeout(timer);
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    $('vault-list').replaceChildren();
    face.clearVaultDerived();
    setMsg(() => t('vault.msg.locked'));
    show();
  }

  // Locking the vault while the list is still loading simply ends the rendering.
  async function renderList() {
    try { await buildList(); } catch (e) { if (e.code !== 'locked') throw e; }
  }

  async function buildList() {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    const items = await Vault.list();
    $('vault-empty').hidden = items.length > 0;
    const grid = $('vault-list');
    grid.replaceChildren();
    for (const [idx, it] of items.entries()) {
      const prev = items.slice(idx + 1).find((o) => o.kind === it.kind);
      const card = document.createElement('div');
      card.className = 'card';
      const img = document.createElement('img');
      const url = URL.createObjectURL(await Vault.getImage(it.id));
      urls.push(url);
      img.src = url;
      const titleText = t(it.kind === 'front' ? 'card.front' : 'card.side', { date: new Date(it.createdAt).toLocaleDateString(getLang()) });
      img.alt = titleText;
      const body = document.createElement('div');
      body.className = 'card-body';
      const title = document.createElement('strong');
      title.textContent = titleText;
      body.append(title);
      const known = Object.values(it.scores);
      if (known.length) {
        const ti = tierIndex(overallScore(it.scores));
        const chip = document.createElement('span');
        chip.className = `tier t-${ti}`;
        chip.textContent = `${t('tier.title')}: ${t(`tier.${TIERS[ti].key}`)}`;
        body.append(chip);
      }
      for (const key of AREA_KEYS) {
        if (it.scores[key] === undefined) continue;
        const line = document.createElement('div');
        line.className = 'muted';
        line.append(`${t(`a.${key}`)}: ${it.scores[key]}`);
        const d = prev && prev.scores[key] !== undefined ? it.scores[key] - prev.scores[key] : 0;
        if (d) {
          const span = document.createElement('span');
          span.className = d > 0 ? 'delta-up' : 'delta-down';
          span.textContent = ` ${d > 0 ? '+' : ''}${d}`;
          line.append(span);
        }
        body.append(line);
      }
      const actions = document.createElement('div');
      actions.className = 'card-actions';
      const open = document.createElement('button');
      open.textContent = t('card.open');
      open.addEventListener('click', async () => { showAnalyze(); await face.openFromVault(it.kind, await Vault.getImage(it.id)); });
      const del = document.createElement('button');
      del.textContent = t('card.delete');
      del.className = 'danger';
      del.addEventListener('click', async () => {
        if (!confirm(t('confirm.delete'))) return;
        await Vault.remove(it.id);
        renderList();
      });
      actions.append(open, del);
      body.append(actions);
      card.append(img, body);
      grid.append(card);
    }
  }

  async function guarded(fn) {
    try { await fn(); } catch (e) { setMsg(() => errorText(e), 'error'); }
  }

  $('create-form').addEventListener('submit', (e) => {
    e.preventDefault();
    guarded(async () => {
      if ($('create-pass').value !== $('create-pass2').value) throw new AppError('mismatch');
      setMsg(() => t('vault.msg.creating'));
      await Vault.create($('create-pass').value);
      $('create-pass').value = ''; $('create-pass2').value = '';
      setMsg(() => t('vault.msg.created'));
      armTimer(IDLE_MS);
      await show();
    });
  });
  $('unlock-form').addEventListener('submit', (e) => {
    e.preventDefault();
    guarded(async () => {
      setMsg(() => t('vault.msg.unlocking'));
      await Vault.unlock($('unlock-pass').value);
      $('unlock-pass').value = '';
      setMsg(() => '');
      armTimer(IDLE_MS);
      await show();
    });
  });
  $('lock-btn').addEventListener('click', lock);
  $('export-btn').addEventListener('click', () => guarded(async () => {
    const url = URL.createObjectURL(await Vault.exportBackup());
    const a = document.createElement('a');
    a.href = url; a.download = 'private-vault-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setMsg(() => t('vault.msg.backup'));
  }));
  $('import-file').addEventListener('change', (e) => guarded(async () => {
    const f = e.target.files[0];
    if (!f) return;
    await Vault.importBackup(f);
    setMsg(() => t('vault.msg.restored'));
    await show();
  }));
  $('wipe-btn').addEventListener('click', () => guarded(async () => {
    if (!confirm(t('confirm.wipe'))) return;
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    face.clearVaultDerived();
    await Vault.wipe();
    setMsg(() => t('vault.msg.erased'));
    await show();
  }));

  for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => armTimer(IDLE_MS));
  document.addEventListener('visibilitychange', () => armTimer(document.hidden ? HIDDEN_MS : IDLE_MS));
  document.addEventListener('languagechange', () => { renderMsg(); renderBadge(); if (Vault.unlocked) guarded(renderList); });

  return {
    show,
    // Used by the "Save to private vault" button. Resolves true when everything was stored.
    async save(items) {
      if (!Vault.unlocked) {
        showVault();
        await show();
        setMsg(() => t('vault.msg.needvault'), 'warn');
        return false;
      }
      for (const it of items) await Vault.add({ kind: it.kind, imageBlob: it.blob, scores: it.scores });
      face.setSaveMessage(() => t(items.length === 1 ? 'save.done.one' : 'save.done.other', { n: items.length }));
      armTimer(IDLE_MS);
      return true;
    },
  };
}
