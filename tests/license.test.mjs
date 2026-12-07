import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
globalThis.crypto ??= webcrypto;
import { issue } from '../tools/license.mjs';
import { verifyLicense, verifyAdmin } from '../js/license.js';

const pair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const priv = await webcrypto.subtle.exportKey('jwk', pair.privateKey), pub = await webcrypto.subtle.exportKey('jwk', pair.publicKey);
const other = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const otherPub = await webcrypto.subtle.exportKey('jwk', other.publicKey);

const token = await issue(priv, 30, 'test', 'pro');
assert.equal((await verifyLicense(token, pub)).plan, 'pro', 'the plan is in the key');
await assert.rejects(verifyLicense(await issue(priv, 30, 'x', 'gold'), pub), { code: 'license_invalid' }, 'an unknown plan is rejected');
assert.equal((await verifyLicense(token, pub)).id, 'test', 'a valid key verifies');
await assert.rejects(verifyLicense(token, otherPub), { code: 'license_invalid' }, 'a key signed by another private key is rejected');
await assert.rejects(verifyLicense(token + 'x', pub), { code: 'license_invalid' }, 'a changed signature is rejected');
const [p, s] = token.split('.');
const forged = Buffer.from(JSON.stringify({ id: 'test', plan: 'max', exp: 9999999999 })).toString('base64url') + '.' + s;
await assert.rejects(verifyLicense(forged, pub), { code: 'license_invalid' }, 'a changed payload is rejected');
await assert.rejects(verifyLicense('garbage', pub), { code: 'license_invalid' });
await assert.rejects(verifyLicense(token, pub, Date.now() / 1000 + 31 * 86400), { code: 'license_expired' }, 'an old key is expired');
const { CONFIG } = await import('../js/config.js');
assert.ok(await verifyAdmin('School0479', CONFIG.admin), 'the admin password is accepted');
assert.ok(!(await verifyAdmin('school0479', CONFIG.admin)), 'a wrong password is rejected');
assert.ok(await verifyAdmin('School0479!', CONFIG.adminOff), 'the admin-off password is accepted');
assert.ok(!(await verifyAdmin('School0479!', CONFIG.admin)), 'the off password does not switch admin on');
assert.ok(!JSON.stringify(CONFIG).includes('School0479'), 'the password itself is not in the config');
console.log('license tests passed');
