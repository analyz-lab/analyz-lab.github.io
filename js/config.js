// Site settings the owner edits. The paywall is off until both paymentUrl and licensePublicKey are filled in.
export const CONFIG = {
  dailyScans: 2,           // free analyses per day before the paywall appears
  paymentUrl: '',          // your PayPal link, for example https://www.paypal.me/yourname/9.99EUR
  licensePublicKey: null,  // public key (JWK object) printed by: node tools/license.mjs keygen
  // Admin password, stored only as a salted PBKDF2-SHA256 hash. Anyone who reads this file can still try to guess it
  // offline, so use a long password. Create a new hash with: node tools/license.mjs admin-hash "<password>"
  admin: { salt: '3f1571b8dc107ea76c04b3b5d3a58071', hash: '22a96e85b6c56db36d984e1fafab1e9758bbfdc87e3054b3fca54aa8ce7e9ec7', iterations: 200000 },
};
export const paywallOn = () => Boolean(CONFIG.paymentUrl && CONFIG.licensePublicKey);
