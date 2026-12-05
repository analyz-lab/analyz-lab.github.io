import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
globalThis.crypto ??= webcrypto;
import { issue } from '../tools/license.mjs';
import { verifyLicense } from '../js/license.js';

const pair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const priv = await webcrypto.subtle.exportKey('jwk', pair.privateKey), pub = await webcrypto.subtle.exportKey('jwk', pair.publicKey);
const other = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const otherPub = await webcrypto.subtle.exportKey('jwk', other.publicKey);

const token = await issue(priv, 30, 'test');
assert.equal((await verifyLicense(token, pub)).id, 'test', 'a valid key verifies');
await assert.rejects(verifyLicense(token, otherPub), { code: 'license_invalid' }, 'a key signed by another private key is rejected');
await assert.rejects(verifyLicense(token + 'x', pub), { code: 'license_invalid' }, 'a changed signature is rejected');
const [p, s] = token.split('.');
const forged = Buffer.from(JSON.stringify({ id: 'test', exp: 9999999999 })).toString('base64url') + '.' + s;
await assert.rejects(verifyLicense(forged, pub), { code: 'license_invalid' }, 'a changed payload is rejected');
await assert.rejects(verifyLicense('garbage', pub), { code: 'license_invalid' });
await assert.rejects(verifyLicense(token, pub, Date.now() / 1000 + 31 * 86400), { code: 'license_expired' }, 'an old key is expired');
console.log('license tests passed');
