// Encrypted photo vault. Everything stays in this browser's IndexedDB; nothing is sent anywhere.
// Passphrase -> PBKDF2-SHA256 (600k iterations) -> AES-256-GCM key (non-extractable, held in memory only).
// Each record is encrypted with its own random IV, and its id is bound in as authenticated data,
// so records cannot be swapped or edited without decryption failing.

import { AppError } from './errors.js';

const DB_NAME = 'private-vault';
const ITERATIONS = 600_000;
const MIN_PASSPHRASE = 12;
const CHECK_TEXT = 'vault-ok-v1';
const enc = new TextEncoder();
const dec = new TextDecoder();

let key = null;

const toB64 = (buf) => {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('meta');
      req.result.createObjectStore('photos', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(store, mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const result = fn(t.objectStore(store));
      t.oncomplete = () => resolve(result.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

const getMeta = () => tx('meta', 'readonly', (s) => s.get('vault'));
const putMeta = (v) => tx('meta', 'readwrite', (s) => s.put(v, 'vault'));

async function deriveKey(passphrase, salt, iterations) {
  if (!window.isSecureContext) throw new AppError('insecure');
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function seal(bytes, aad) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(aad) }, key, bytes);
  return { iv: toB64(iv), data: toB64(ct) };
}

async function open(sealed, aad) {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(sealed.iv), additionalData: enc.encode(aad) }, key, fromB64(sealed.data));
}

function requireUnlocked() {
  if (!key) throw new AppError('locked');
}

function checkPassphrase(passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < MIN_PASSPHRASE) {
    throw new AppError('pass_short', { min: MIN_PASSPHRASE });
  }
}

export const Vault = {
  MIN_PASSPHRASE,

  get unlocked() { return key !== null; },

  async exists() { return (await getMeta()) !== undefined; },

  async create(passphrase) {
    checkPassphrase(passphrase);
    if (await this.exists()) throw new AppError('exists');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    key = await deriveKey(passphrase, salt, ITERATIONS);
    await putMeta({ salt: toB64(salt), iterations: ITERATIONS, check: await seal(enc.encode(CHECK_TEXT), 'check') });
  },

  async unlock(passphrase) {
    const meta = await getMeta();
    if (!meta) throw new AppError('no_vault');
    const candidate = await deriveKey(passphrase, fromB64(meta.salt), meta.iterations);
    const previous = key;
    key = candidate;
    try {
      if (dec.decode(await open(meta.check, 'check')) !== CHECK_TEXT) throw new Error('bad check');
    } catch {
      key = previous;
      throw new AppError('wrong_pass');
    }
  },

  lock() { key = null; },

  async add({ kind, imageBlob, scores }) {
    requireUnlocked();
    const id = crypto.randomUUID();
    const meta = await seal(enc.encode(JSON.stringify({ kind, scores, createdAt: new Date().toISOString() })), `meta:${id}`);
    const img = await seal(await imageBlob.arrayBuffer(), `img:${id}`);
    await tx('photos', 'readwrite', (s) => s.put({ id, meta, img }));
    return id;
  },

  async list() {
    requireUnlocked();
    const records = await tx('photos', 'readonly', (s) => s.getAll());
    const items = [];
    for (const r of records) {
      requireUnlocked(); // the vault may have been locked while earlier records were loading
      const m = JSON.parse(dec.decode(await open(r.meta, `meta:${r.id}`)));
      items.push({ id: r.id, ...m });
    }
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getImage(id) {
    requireUnlocked();
    const r = await tx('photos', 'readonly', (s) => s.get(id));
    if (!r) throw new AppError('not_found');
    requireUnlocked();
    return new Blob([await open(r.img, `img:${id}`)], { type: 'image/jpeg' });
  },

  async remove(id) {
    requireUnlocked();
    await tx('photos', 'readwrite', (s) => s.delete(id));
  },

  // The backup contains only data that is already encrypted; it is useless without the passphrase.
  async exportBackup() {
    const meta = await getMeta();
    if (!meta) throw new AppError('no_vault');
    const photos = await tx('photos', 'readonly', (s) => s.getAll());
    return new Blob([JSON.stringify({ format: 'private-vault-backup-1', meta, photos })], { type: 'application/json' });
  },

  async importBackup(file) {
    if (await this.exists()) throw new AppError('import_blocked');
    let data;
    try { data = JSON.parse(await file.text()); } catch { throw new AppError('bad_backup'); }
    if (data.format !== 'private-vault-backup-1' || !data.meta || !Array.isArray(data.photos)) {
      throw new AppError('bad_backup');
    }
    await putMeta(data.meta);
    for (const p of data.photos) await tx('photos', 'readwrite', (s) => s.put(p));
  },

  async wipe() {
    key = null;
    await new Promise((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = resolve;
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new AppError('blocked'));
    });
  },
};
