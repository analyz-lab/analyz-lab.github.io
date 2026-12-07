// Owner tool, runs on your own computer (needs Node 18 or newer). Never upload the private key.
//   node tools/license.mjs keygen               creates license-private.jwk.json and prints the public key for js/config.js
//   node tools/license.mjs admin-hash "<password>"   prints the admin password hash for js/config.js
//   node tools/license.mjs issue --plan pro --days 30   prints a licence key for the pro or max plan (optional: --id some-label)
import fs from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const PRIVATE_FILE = 'license-private.jwk.json';
const b64u = (buf) => Buffer.from(buf).toString('base64url');

export async function issue(privateJwk, days, id, plan, nowSec = Date.now() / 1000) {
  const key = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const payload = Buffer.from(JSON.stringify({ id, plan, exp: Math.floor(nowSec + days * 86400) }));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, payload);
  return `${b64u(payload)}.${b64u(sig)}`;
}

if (process.argv[1] && process.argv[1].endsWith('license.mjs')) {
  const [cmd, ...rest] = process.argv.slice(2);
  const arg = (name, dflt) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : dflt; };
  if (cmd === 'keygen') {
    if (fs.existsSync(PRIVATE_FILE)) throw new Error(`${PRIVATE_FILE} already exists; refusing to overwrite it`);
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    fs.writeFileSync(PRIVATE_FILE, JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey)), { mode: 0o600 });
    console.log(`Private key saved to ${PRIVATE_FILE}. Keep it secret and never commit it.\nPublic key for js/config.js (licensePublicKey):\n`);
    console.log(JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey)));
  } else if (cmd === 'admin-hash') {
    const password = rest[0];
    if (!password || password.length < 12) throw new Error('give a password of at least 12 characters');
    const salt = crypto.getRandomValues(new Uint8Array(16)), iterations = 200000;
    const base = await crypto.subtle.importKey('raw', Buffer.from(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base, 256);
    console.log(`admin: { salt: '${Buffer.from(salt).toString('hex')}', hash: '${Buffer.from(bits).toString('hex')}', iterations: ${iterations} },`);
  } else if (cmd === 'issue') {
    const days = Number(arg('days', '30'));
    if (!(days > 0)) throw new Error('--days must be a positive number');
    const plan = arg('plan', '');
    if (plan !== 'pro' && plan !== 'max') throw new Error('--plan must be pro or max');
    console.log(await issue(JSON.parse(fs.readFileSync(PRIVATE_FILE, 'utf8')), days, arg('id', 'customer'), plan));
  } else {
    throw new Error('Usage: node tools/license.mjs keygen | issue --days 30 [--id label]');
  }
}
