// Settings (gear button): frame-rate cap, colour vibrancy, reduced motion, intro on or off, and deleting all data.
// Settings are kept in localStorage. There are no server accounts: "delete account" removes everything this site
// stored in this browser, which is all the data there is.
import { t } from './i18n.js';

const KEY = 'settings-v1', VAULT_DB = 'private-vault', CONFIRM_WORD = 'DELETE';
const DEFAULTS = { fps: 60, vibrancy: 100, reduceMotion: false, intro: true };
const $ = (id) => document.getElementById(id);

export const settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };

function apply() {
  const root = document.documentElement;
  root.style.setProperty('--vibrancy', String(settings.vibrancy / 100));
  root.classList.toggle('tinted', settings.vibrancy !== 100);
  root.classList.toggle('reduce-motion', settings.reduceMotion);
  root.classList.toggle('no-intro', !settings.intro);
  document.dispatchEvent(new Event('settingschange'));
}

async function deleteEverything() {
  localStorage.clear();
  sessionStorage.clear();
  await new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(VAULT_DB);
    req.onsuccess = resolve;
    req.onerror = () => reject(req.error);
    req.onblocked = resolve; // finishes as soon as the page reloads and the last connection closes
  });
  location.replace(location.pathname);
}

export function initSettings() {
  const dlg = $('settings'), step1 = $('delete-step1'), step2 = $('delete-step2'), word = $('delete-word');
  const save = () => { localStorage.setItem(KEY, JSON.stringify(settings)); apply(); };

  function render() {
    $('set-fps').value = String(settings.fps);
    $('set-vibrancy').value = String(settings.vibrancy);
    $('set-vibrancy-val').textContent = `${settings.vibrancy}%`;
    $('set-motion').checked = settings.reduceMotion;
    $('set-intro').checked = settings.intro;
    word.placeholder = CONFIRM_WORD;
    $('delete-word-label').textContent = t('settings.delete.type', { word: CONFIRM_WORD });
  }
  const resetDelete = () => { step1.hidden = true; step2.hidden = true; word.value = ''; $('delete-final').disabled = true; };

  $('settings-btn').addEventListener('click', () => { render(); resetDelete(); dlg.showModal(); });
  $('settings-close').addEventListener('click', () => dlg.close());
  $('set-fps').addEventListener('change', (e) => { settings.fps = Number(e.target.value); save(); });
  $('set-vibrancy').addEventListener('input', (e) => { settings.vibrancy = Number(e.target.value); $('set-vibrancy-val').textContent = `${settings.vibrancy}%`; save(); });
  $('set-motion').addEventListener('change', (e) => { settings.reduceMotion = e.target.checked; save(); });
  $('set-intro').addEventListener('change', (e) => { settings.intro = e.target.checked; save(); });
  $('settings-reset').addEventListener('click', () => { Object.assign(settings, DEFAULTS); save(); render(); });

  // Two warnings: the first explains what is lost, the second asks to type the confirm word.
  $('delete-start').addEventListener('click', () => { step1.hidden = false; step2.hidden = true; });
  $('delete-cancel1').addEventListener('click', resetDelete);
  $('delete-next').addEventListener('click', () => { step1.hidden = true; step2.hidden = false; word.focus(); });
  $('delete-cancel2').addEventListener('click', resetDelete);
  word.addEventListener('input', () => { $('delete-final').disabled = word.value.trim() !== CONFIRM_WORD; });
  $('delete-final').addEventListener('click', () => { if (word.value.trim() === CONFIRM_WORD) deleteEverything(); });

  document.addEventListener('languagechange', render);
  apply();
}
