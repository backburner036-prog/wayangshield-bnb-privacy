// WayangShield seal/open core. Shared by index.html (browser) and test.mjs (Node).
// AES-GCM-256, fresh key + IV per intent, plaintext padded to a fixed length so
// ciphertext length leaks neither the amount's digit count nor the route memo.
// Commitment = SHA-256(ciphertext): with a fresh 256-bit key per intent it cannot
// be brute-forced from a guessable amount or a known recipient address.

export const PADDED_PLAINTEXT_BYTES = 256;
const LENGTH_PREFIX_BYTES = 4;
export const MAX_INTENT_BYTES = PADDED_PLAINTEXT_BYTES - LENGTH_PREFIX_BYTES;
// AES-GCM appends a 16-byte authentication tag.
export const CIPHERTEXT_BYTES = PADDED_PLAINTEXT_BYTES + 16;

const subtle = () => globalThis.crypto.subtle;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex) {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (clean.length % 2 !== 0 || /[^0-9a-fA-F]/.test(clean)) throw new Error('invalid hex');
  return Uint8Array.from(clean.match(/../g) ?? [], (h) => parseInt(h, 16));
}

export function bytesToBase64Url(bytes) {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export function base64UrlToBytes(text) {
  const b64 = text.replaceAll('-', '+').replaceAll('_', '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

function padIntent(intent) {
  const payload = encoder.encode(JSON.stringify(intent));
  if (payload.length > MAX_INTENT_BYTES) {
    throw new Error(`intent too large: ${payload.length} bytes (max ${MAX_INTENT_BYTES})`);
  }
  const padded = new Uint8Array(PADDED_PLAINTEXT_BYTES);
  // Random fill first, then length prefix + payload, so padding bytes are
  // indistinguishable from ciphertext after encryption and never all-zero.
  globalThis.crypto.getRandomValues(padded);
  new DataView(padded.buffer).setUint32(0, payload.length, false);
  padded.set(payload, LENGTH_PREFIX_BYTES);
  return padded;
}

function unpadIntent(padded) {
  if (padded.length !== PADDED_PLAINTEXT_BYTES) throw new Error('unexpected plaintext length');
  const length = new DataView(padded.buffer, padded.byteOffset).getUint32(0, false);
  if (length > MAX_INTENT_BYTES) throw new Error('corrupt length prefix');
  return JSON.parse(decoder.decode(padded.subarray(LENGTH_PREFIX_BYTES, LENGTH_PREFIX_BYTES + length)));
}

export async function commitmentOf(ciphertextBytes) {
  const digest = await subtle().digest('SHA-256', ciphertextBytes);
  return '0x' + bytesToHex(new Uint8Array(digest));
}

/**
 * Seal a payroll intent {to, amount, memo, ts}.
 * Returns { note, key } where note = {v, iv, ciphertext, commitment} is safe to
 * share/store, and key is a CryptoKey that stays in memory unless the user
 * explicitly exports it for the recipient (exportKeyBase64Url).
 */
export async function sealIntent(intent) {
  const key = await subtle().generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(
    await subtle().encrypt({ name: 'AES-GCM', iv }, key, padIntent(intent)),
  );
  const note = {
    v: 1,
    iv: bytesToBase64Url(iv),
    ciphertext: bytesToBase64Url(ciphertext),
    commitment: await commitmentOf(ciphertext),
  };
  return { note, key };
}

export async function exportKeyBase64Url(key) {
  return bytesToBase64Url(new Uint8Array(await subtle().exportKey('raw', key)));
}

export async function importKeyBase64Url(text) {
  return subtle().importKey('raw', base64UrlToBytes(text), { name: 'AES-GCM' }, false, ['decrypt']);
}

/** Verify a note's commitment matches its ciphertext (the onchain check). */
export async function verifyCommitment(note) {
  return (await commitmentOf(base64UrlToBytes(note.ciphertext))) === note.commitment;
}

/**
 * Open a sealed note. `key` is a CryptoKey (local reveal) or a base64url raw
 * key exported by the sender (recipient reveal). Throws on wrong key or on
 * tampered ciphertext (AES-GCM tag verification).
 */
export async function openNote(note, key) {
  if (!(await verifyCommitment(note))) throw new Error('commitment mismatch: note was altered');
  const cryptoKey = typeof key === 'string' ? await importKeyBase64Url(key) : key;
  const padded = new Uint8Array(
    await subtle().decrypt(
      { name: 'AES-GCM', iv: base64UrlToBytes(note.iv) },
      cryptoKey,
      base64UrlToBytes(note.ciphertext),
    ),
  );
  return unpadIntent(padded);
}
