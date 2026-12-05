// Free trial and licence gate. Everything stays on the device: a counter and the licence key in localStorage.
// This is a trial limit, not copy protection: anyone can clear their browser data, which is acceptable for a trial.
import { CONFIG, paywallOn } from './config.js';
import { verifyLicense } from './license.js';
import { AppError } from './errors.js';
import { t, errorText } from './i18n.js';

const TRIAL_KEY = 'trial-v1', LICENSE_KEY = 'license-v1';
const $ = (id) => document.getElementById(id);
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* not persisted */ } };

export function initPaywall() {
  const dlg = $('paywall'), note = $('trial-note'), msg = $('license-msg');
  let licensed = false;
  const used = () => Number(read(TRIAL_KEY)) || 0;
  const left = () => Math.max(0, CONFIG.trialScans - used());

  function renderNote() {
    note.hidden = !paywallOn() || licensed;
    note.textContent = t(left() ? 'trial.left' : 'trial.over', { n: left() });
  }
  async function check(token) {
    await verifyLicense(token, CONFIG.licensePublicKey);
    licensed = true;
  }
  async function start() {
    if (!paywallOn()) return;
    const saved = read(LICENSE_KEY);
    if (saved) { try { await check(saved); } catch { licensed = false; } }
    $('pay-link').href = CONFIG.paymentUrl;
    renderNote();
  }
  $('license-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const token = $('license-input').value.trim();
      await check(token);
      write(LICENSE_KEY, token);
      $('license-input').value = '';
      msg.textContent = t('license.ok'); msg.className = 'status';
      renderNote();
      setTimeout(() => dlg.close(), 900);
    } catch (err) {
      msg.textContent = err instanceof AppError ? errorText(err) : t('err.unexpected', { message: err.message }); msg.className = 'status error';
    }
  });
  $('paywall-close').addEventListener('click', () => dlg.close());
  document.addEventListener('languagechange', renderNote);
  const ready = start();

  return {
    // Call before an analysis. Throws AppError('trial_over') (and opens the dialog) when the trial is used up.
    async beforeScan() {
      await ready;
      if (!paywallOn() || licensed || left() > 0) return;
      msg.textContent = ''; dlg.showModal();
      throw new AppError('trial_over');
    },
    countScan() { if (paywallOn() && !licensed) { write(TRIAL_KEY, String(used() + 1)); renderNote(); } },
  };
}
