// Small helpers for building and checking real JWTs in the browser.
// Uses the Web Crypto API, so nothing leaves the page.

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** bytes -> base64url (no padding), the encoding every JWT part uses */
export function bytesToBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url -> bytes. Throws if the text is not valid base64url. */
export function base64UrlToBytes(text) {
  let base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  const binary = atob(base64);
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
}

export const encodeJson = (obj) => bytesToBase64Url(encoder.encode(JSON.stringify(obj)));
export const decodeJson = (part) => JSON.parse(decoder.decode(base64UrlToBytes(part)));

/** HMAC-SHA256 over `data` with `secret`, returned as base64url. */
export async function hmacSha256(data, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return bytesToBase64Url(new Uint8Array(signature));
}

/** Build a signed HS256 token from a payload object. */
export async function signHs256(payload, secret) {
  const header = encodeJson({ alg: 'HS256', typ: 'JWT' });
  const body = encodeJson(payload);
  const signature = await hmacSha256(`${header}.${body}`, secret);
  return `${header}.${body}.${signature}`;
}

/**
 * Decode and verify an HS256 token.
 * Returns { header, payload, parts, signatureValid, error }.
 */
export async function inspectHs256(token, secret) {
  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    return { parts, error: `A signed JWT has 3 parts; this has ${parts.length}.` };
  }
  try {
    const header = decodeJson(parts[0]);
    const payload = decodeJson(parts[1]);
    const expected = await hmacSha256(`${parts[0]}.${parts[1]}`, secret);
    return { header, payload, parts, signatureValid: expected === parts[2] };
  } catch {
    return { parts, error: 'The header or payload is not valid base64url JSON.' };
  }
}

export const nowSeconds = () => Math.floor(Date.now() / 1000);
