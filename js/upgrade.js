// "Upgrade now" button (top left): a window with one tab per plan, what it includes, the price and how to get it.
import { CONFIG } from './config.js';
import { t } from './i18n.js';

const PLANS = ['free', 'pro', 'max'];
const TABS = [...PLANS, 'admin'];
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export function initUpgrade({ paywall }) {
  const dlg = $('upgrade'), tabs = $('upgrade-tabs'), panel = $('upgrade-panel');
  let shown = 'pro';

  function render() {
    const current = paywall.plan();
    tabs.replaceChildren(...TABS.map((name) => {
      const b = el('button', name === shown ? 'active' : '', t(name === 'admin' ? 'admin.title' : `plan.${name}`));
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(name === shown));
      b.addEventListener('click', () => { shown = name; render(); });
      return b;
    }));

    if (shown === 'admin') { renderAdmin(); return; }
    const head = el('div', 'up-head');
    head.append(el('h3', '', t(`plan.${shown}`)), el('strong', 'up-price', shown === 'free' ? t('upgrade.free') : CONFIG.plans[shown].price));
    if (shown === current) head.append(el('span', 'tier t-5', t('upgrade.current')));
    const list = el('ul', 'up-list');
    for (const key of t(`upgrade.${shown}.list`).split('|')) list.append(el('li', '', key));
    panel.replaceChildren(head, list);

    if (shown === 'free' || PLANS.indexOf(shown) <= PLANS.indexOf(current)) return;
    if (CONFIG.plans[shown].url) {
      const buy = el('a', 'go-small', t('paywall.buy', { plan: t(`plan.${shown}`) }));
      buy.href = CONFIG.plans[shown].url;
      buy.target = '_blank'; buy.rel = 'noopener noreferrer';
      panel.append(buy);
    } else panel.append(el('p', 'muted fine', t('paywall.soon')));
    const key = el('button', 'link', t('upgrade.havekey'));
    key.type = 'button';
    key.addEventListener('click', () => { dlg.close(); paywall.open(); });
    panel.append(key);
  }

  // The admin tab only asks for the password; it does not list what it unlocks.
  function renderAdmin() {
    const form = el('form', 'up-admin');
    const input = el('input');
    input.type = 'password'; input.autocomplete = 'off'; input.required = true; input.placeholder = t('admin.ph');
    input.setAttribute('aria-label', t('admin.ph'));
    const note = el('p', 'status');
    note.setAttribute('role', 'status');
    form.append(input, el('button', '', t('admin.go')));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = await paywall.unlockAdmin(input.value);
      input.value = '';
      note.textContent = t(ok ? `admin.${ok}` : 'admin.bad');
      note.className = ok ? 'status' : 'status error';
    });
    panel.replaceChildren(el('h3', '', t('admin.title')), form, note);
    input.focus();
  }

  $('upgrade-btn').addEventListener('click', () => { shown = paywall.plan() === 'pro' ? 'max' : 'pro'; render(); dlg.showModal(); });
  $('upgrade-close').addEventListener('click', () => dlg.close());
  document.addEventListener('languagechange', () => { if (dlg.open) render(); });
  document.addEventListener('planchange', () => { if (dlg.open && shown !== 'admin') render(); });
}
