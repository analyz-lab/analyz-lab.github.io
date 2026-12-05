// Site settings the owner edits. The paywall is off until both paymentUrl and licensePublicKey are filled in.
export const CONFIG = {
  trialScans: 3,           // free analyses before the paywall appears
  paymentUrl: '',          // payment link from your payment provider (for example a Stripe Payment Link)
  licensePublicKey: null,  // public key (JWK object) printed by: node tools/license.mjs keygen
};
export const paywallOn = () => Boolean(CONFIG.paymentUrl && CONFIG.licensePublicKey);
