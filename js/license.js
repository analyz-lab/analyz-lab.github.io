// Licence keys: "payload.signature", both base64url. The payload is JSON {id, exp} (exp in Unix seconds) and the
// signature is ECDSA P-256 / SHA-256 over the payload text. The site only holds the public key, so it can check a
// key without any server and without learning anything about the buyer.
import { AppError } from './errors.js';

const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function verifyLicense(token, publicJwk, nowSec = Date.now() / 1000) {
  const parts = String(token).trim().split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) throw new AppError('license_invalid');
  let payload, sig;
  try { payload = bytes(parts[0]); sig = bytes(parts[1]); } catch { throw new AppError('license_invalid'); }
  const key = await crypto.subtle.importKey('jwk', publicJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, sig, payload);
  if (!ok) throw new AppError('license_invalid');
  const data = JSON.parse(new TextDecoder().decode(payload));
  if (typeof data.exp !== 'number' || data.exp < nowSec) throw new AppError('license_expired');
  return data;
}
