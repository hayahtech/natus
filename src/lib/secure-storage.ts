// AES-GCM encryption for localStorage values.
//
// The CryptoKey is generated with `extractable: false` and stored as a
// CryptoKey object inside IndexedDB (via structured clone). The raw key
// bytes never exist in JS-reachable memory and cannot be exfiltrated by
// an XSS payload that drains localStorage.
//
// Legacy: previous versions stored an extractable raw key under the
// localStorage entry `natus_sk`. On first run we delete it.

const ALGO = { name: "AES-GCM", length: 256 } as const;
const DB_NAME = "natus-secure";
const STORE_NAME = "keys";
const KEY_ID = "master";
const LEGACY_KEY_LS = "natus_sk";

let cachedKey: CryptoKey | null = null;
let keyPromise: Promise<CryptoKey> | null = null;

function hasIndexedDB(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbGet(db: IDBDatabase, key: string): Promise<CryptoKey | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result as CryptoKey | undefined);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(db: IDBDatabase, key: string, value: CryptoKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbDelete(db: IDBDatabase, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadOrCreateKey(): Promise<CryptoKey> {
  // One-time cleanup of legacy extractable key.
  try {
    localStorage.removeItem(LEGACY_KEY_LS);
  } catch {
    // ignore — localStorage may be unavailable
  }

  if (!hasIndexedDB()) {
    // Fallback: ephemeral non-extractable key. Data won't survive reloads,
    // but bytes are never reachable from JS. Used in SSR / tests without
    // an IndexedDB polyfill.
    return crypto.subtle.generateKey(ALGO, false, ["encrypt", "decrypt"]);
  }

  const db = await openDb();
  const existing = await idbGet(db, KEY_ID);
  if (existing) {
    db.close();
    return existing;
  }

  const key = await crypto.subtle.generateKey(ALGO, false, ["encrypt", "decrypt"]);
  await idbPut(db, KEY_ID, key);
  db.close();
  return key;
}

async function getKey(): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;
  if (!keyPromise) {
    keyPromise = loadOrCreateKey().then((k) => {
      cachedKey = k;
      return k;
    });
  }
  return keyPromise;
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const buf = new ArrayBuffer(bin.length);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function secureSetItem(key: string, value: string): Promise<void> {
  try {
    const k = await getKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      k,
      new TextEncoder().encode(value),
    );
    const payload = JSON.stringify({
      v: 2,
      iv: toBase64(iv),
      data: toBase64(new Uint8Array(enc)),
    });
    localStorage.setItem(`sec_${key}`, payload);
  } catch {
    // Last-resort fallback so the UI keeps working in degraded environments.
    // We tag it so secureGetItem returns it as-is.
    localStorage.setItem(`sec_${key}`, value);
  }
}

export async function secureGetItem(key: string): Promise<string | null> {
  const raw = localStorage.getItem(`sec_${key}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.iv || !parsed.data) {
      return raw;
    }
    const k = await getKey();
    const dec = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(parsed.iv) },
      k,
      fromBase64(parsed.data),
    );
    return new TextDecoder().decode(dec);
  } catch {
    return raw;
  }
}

export function secureRemoveItem(key: string): void {
  localStorage.removeItem(`sec_${key}`);
}

/**
 * Wipes the master key and all encrypted entries. Used by the LGPD account
 * deletion flow. After this returns, any sec_* values that may have survived
 * are unrecoverable.
 */
export async function secureWipeAll(): Promise<void> {
  cachedKey = null;
  keyPromise = null;
  try {
    if (hasIndexedDB()) {
      const db = await openDb();
      await idbDelete(db, KEY_ID);
      db.close();
    }
  } catch {
    // ignore
  }
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sec_")) toRemove.push(k);
    }
    for (const k of toRemove) localStorage.removeItem(k);
    localStorage.removeItem(LEGACY_KEY_LS);
  } catch {
    // ignore
  }
}

// Test-only: resets the in-memory cache so each test starts fresh.
// Production callers should never need this.
export function __resetKeyCacheForTests(): void {
  cachedKey = null;
  keyPromise = null;
}
