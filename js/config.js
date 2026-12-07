// Site settings the owner edits. The paywall is off (everything unlocked) until both PayPal links and licensePublicKey are filled in.
export const CONFIG = {
  // Plans, lowest first. `daily` is the number of analyses per day; `url` is your PayPal link for that plan,
  // for example https://www.paypal.me/yourname/5.99EUR. Licence keys carry the plan name (pro or max).
  plans: {
    free: { daily: 2 },
    pro: { daily: 10, price: '5.99 € / month', url: '' },
    max: { daily: Infinity, price: '11.99 € / month', url: '' },
  },
  // Which plan unlocks which feature (free features are not listed).
  features: { ascend: 'pro', upscale: 'pro', ranking: 'max' },
  licensePublicKey: null,  // public key (JWK object) printed by: node tools/license.mjs keygen
  // Admin password, stored only as a salted PBKDF2-SHA256 hash. Anyone who reads this file can still try to guess it
  // offline, so use a long password. Create a new hash with: node tools/license.mjs admin-hash "<password>"
  admin: { salt: '3f1571b8dc107ea76c04b3b5d3a58071', hash: '22a96e85b6c56db36d984e1fafab1e9758bbfdc87e3054b3fca54aa8ce7e9ec7', iterations: 200000 },
};
export const paywallOn = () => Boolean(CONFIG.plans.pro.url && CONFIG.plans.max.url && CONFIG.licensePublicKey);
export const PLAN_ORDER = ['free', 'pro', 'max'];
