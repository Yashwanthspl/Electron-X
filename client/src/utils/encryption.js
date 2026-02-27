/**
 * E2E Encryption utilities using Web Crypto API (AES-256-GCM)
 * The server never sees the encryption key — it's stored in the URL hash.
 */

/** Generate a random AES-256-GCM key */
export async function generateKey() {
  return crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // extractable
    ['encrypt', 'decrypt']
  );
}

/** Export a CryptoKey to a URL-safe base64 string */
export async function exportKey(key) {
  const raw = await crypto.subtle.exportKey('raw', key);
  return bufferToBase64(raw);
}

/** Import a base64 string back to a CryptoKey */
export async function importKey(base64Key) {
  const raw = base64ToBuffer(base64Key);
  return crypto.subtle.importKey(
    'raw',
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
}

/**
 * Encrypt content string.
 * Returns a string in format: "ENC:<base64(iv + ciphertext)>"
 */
export async function encryptContent(content, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV for GCM
  const encoder = new TextEncoder();
  const data = encoder.encode(content);

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );

  // Combine IV + ciphertext into a single buffer
  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), iv.length);

  return 'ENC:' + bufferToBase64(combined.buffer);
}

/**
 * Decrypt content string.
 * Input should be in format: "ENC:<base64(iv + ciphertext)>"
 */
export async function decryptContent(encryptedString, key) {
  if (!encryptedString.startsWith('ENC:')) {
    throw new Error('Content is not encrypted');
  }

  const base64 = encryptedString.slice(4); // Remove "ENC:" prefix
  const combined = new Uint8Array(base64ToBuffer(base64));

  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

/** Check if content is encrypted */
export function isEncrypted(content) {
  return typeof content === 'string' && content.startsWith('ENC:');
}

/** Extract encryption key from URL hash (e.g. #key=abc123) */
export function getKeyFromHash() {
  const hash = window.location.hash;
  if (!hash) return null;
  const match = hash.match(/key=([A-Za-z0-9+/=_-]+)/);
  return match ? match[1] : null;
}

// ---- Helpers ----

function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64ToBuffer(base64) {
  // Restore standard base64 from URL-safe
  let std = base64.replace(/-/g, '+').replace(/_/g, '/');
  while (std.length % 4) std += '=';
  const binary = atob(std);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
