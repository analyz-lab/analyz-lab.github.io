// Plans (free, pro, max), daily scan limits and feature locks. Everything stays on the device: a counter, the licence key
// and the admin flag in localStorage. This is a usage limit, not copy protection: anyone can clear their browser data
// or edit this script.
import { CONFIG, paywallOn, PLAN_ORDER } from './config.js';
import { verifyLicense, verifyAdmin } from './license.js';
import { AppError } from './errors.js';
import { t, errorText } from './i18n.js';

const SCANS_KEY = 'scans-v1', LICENSE_KEY = 'license-v1', ADMIN_KEY = 'admin-v1';
const $ = (id) => document.getElementById(id);
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* not persisted */ } };
const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const rank = (plan) => PLAN_ORDER.indexOf(plan);

export function initPaywall() {
  const dlg = $('paywall'), note = $('trial-note'), msg = $('license-msg');
  let plan = paywallOn() ? 'free' : 'max'; // with the paywall off everything is unlocked
  const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD in the visitor's time zone
  const used = () => { const [day, n] = (read(SCANS_KEY) ?? '').split('|'); return day === today() ? Number(n) || 0 : 0; };
  const left = () => Math.max(0, CONFIG.plans[plan].daily - used());
  const setPlan = (p) => { plan = p; renderNote(); document.dispatchEvent(new Event('planchange')); };

  function renderNote() {
    note.hidden = !paywallOn() || left() === Infinity;
    if (note.hidden) return;
    note.textContent = t(left() ? 'trial.left' : 'trial.over', { n: left(), plan: t(`plan.${plan}`) });
  }
  function renderPlans() {
    $('plan-list').replaceChildren(...['pro', 'max'].map((name) => {
      const box = document.createElement('div');
      box.className = 'plan-box';
      const head = document.createElement('strong');
      head.textContent = `${t(`plan.${name}`)} · ${CONFIG.plans[name].price}`;
      const what = document.createElement('p');
      what.className = 'muted fine';
      what.textContent = t(`plan.${name}.what`);
      box.append(head, what);
      if (CONFIG.plans[name].url) {
        const buy = document.createElement('a');
        buy.className = 'go-small';
        buy.href = CONFIG.plans[name].url;
        buy.target = '_blank'; buy.rel = 'noopener noreferrer';
        buy.textContent = t('paywall.buy', { plan: t(`plan.${name}`) });
        box.append(buy);
      } else box.append(el('p', 'muted fine', t('paywall.soon')));
      return box;
    }));
  }
  async function check(token) {
    const data = await verifyLicense(token, CONFIG.licensePublicKey);
    setPlan(data.plan);
  }
  async function start() {
    if (!paywallOn()) return;
    const saved = read(LICENSE_KEY);
    if (saved) { try { await check(saved); } catch { /* an expired or invalid key leaves the free plan */ } }
    if (read(ADMIN_KEY) === CONFIG.admin.hash) setPlan('max');
    renderPlans();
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
      setTimeout(() => dlg.close(), 900);
    } catch (err) {
      msg.textContent = err instanceof AppError ? errorText(err) : t('err.unexpected', { message: err.message }); msg.className = 'status error';
    }
  });
  // Returns 'on' or 'off' when the password switches admin access (the Max plan) on or off, otherwise null.
  async function unlockAdmin(password) {
    if (await verifyAdmin(password, CONFIG.admin)) {
      write(ADMIN_KEY, CONFIG.admin.hash);
      setPlan('max');
      return 'on';
    }
    if (await verifyAdmin(password, CONFIG.adminOff)) {
      try { localStorage.removeItem(ADMIN_KEY); } catch { /* nothing stored */ }
      setPlan('free');
      const saved = read(LICENSE_KEY);
      if (saved) { try { await check(saved); } catch { /* an expired or invalid key leaves the free plan */ } }
      return 'off';
    }
    return null;
  }
  $('admin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = await unlockAdmin($('admin-input').value);
    $('admin-input').value = '';
    if (ok) {
      msg.textContent = t(`admin.${ok}`); msg.className = 'status';
      setTimeout(() => dlg.close(), 900);
    } else {
      msg.textContent = t('admin.bad'); msg.className = 'status error';
    }
  });
  $('paywall-close').addEventListener('click', () => dlg.close());
  document.addEventListener('languagechange', () => { renderPlans(); renderNote(); });
  const ready = start();

  // `limit` is true when today's scans ran out; otherwise the window is opened to activate a key.
  const openDialog = (limit = false) => {
    msg.textContent = '';
    $('paywall-title').textContent = t(limit ? 'paywall.title' : 'paywall.keytitle');
    $('paywall-text').hidden = !limit;
    dlg.showModal();
  };
  return {
    // Call before an analysis. Throws AppError('trial_over') (and opens the dialog) when today's scans are used up.
    async beforeScan() {
      await ready;
      if (left() > 0) return;
      openDialog(true);
      throw new AppError('trial_over');
    },
    countScan() { if (left() !== Infinity) { write(SCANS_KEY, `${today()}|${used() + 1}`); renderNote(); } },
    // Whether the current plan includes a feature ('ascend', 'upscale', 'ranking').
    allows: (feature) => rank(plan) >= rank(CONFIG.features[feature] ?? 'free'),
    planFor: (feature) => CONFIG.features[feature],
    plan: () => plan,
    unlockAdmin,
    open: () => openDialog(false),
  };
}
