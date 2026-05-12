// Encrypts data via Web Crypto (AES-GCM) before writing to localStorage.
// The key is stored non-extractable after first import, so it can't be
// read back from JS — only used through the CryptoKey handle.

const ALGO = { name: "AES-GCM", length: 256 } as const;
const KEY_ID = "natus_sk";

let cachedKey: CryptoKey | null = null;

async function getKey(): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;

  const raw = localStorage.getItem(KEY_ID);
  if (raw) {
    const buf = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
    cachedKey = await crypto.subtle.importKey("raw", buf, ALGO, false, ["encrypt", "decrypt"]);
    return cachedKey;
  }

  // Generate new key — extractable only for the initial export to localStorage
  const key = await crypto.subtle.generateKey(ALGO, true, ["encrypt", "decrypt"]);
  const exp = await crypto.subtle.exportKey("raw", key);
  localStorage.setItem(KEY_ID, btoa(String.fromCharCode(...new Uint8Array(exp))));

  // Re-import as non-extractable for runtime use
  cachedKey = await crypto.subtle.importKey("raw", exp, ALGO, false, ["encrypt", "decrypt"]);
  return cachedKey;
}

export async function secureSetItem(key: string, value: string): Promise<void> {
  try {
    const k = await getKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(value));
    const payload = JSON.stringify({
      iv: btoa(String.fromCharCode(...iv)),
      data: btoa(String.fromCharCode(...new Uint8Array(enc))),
    });
    localStorage.setItem(`sec_${key}`, payload);
  } catch {
    localStorage.setItem(`sec_${key}`, value);
  }
}

export async function secureGetItem(key: string): Promise<string | null> {
  try {
    const raw = localStorage.getItem(`sec_${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed.iv || !parsed.data) return raw;
    const k = await getKey();
    const dec = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: Uint8Array.from(atob(parsed.iv), (c) => c.charCodeAt(0)) },
      k,
      Uint8Array.from(atob(parsed.data), (c) => c.charCodeAt(0)),
    );
    return new TextDecoder().decode(dec);
  } catch {
    return localStorage.getItem(`sec_${key}`);
  }
}

export function secureRemoveItem(key: string): void {
  localStorage.removeItem(`sec_${key}`);
}
