/**
 * Minimal helpers to build and check real HS256 JWTs in the browser.
 * Everything runs locally with the Web Crypto API.
 *
 * This is teaching code for the playground. In a real service, use a maintained
 * library such as `jose`, which also checks iss, aud, typ and more.
 */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export type JwtHeader = { alg: string; typ?: string; kid?: string } & Record<string, unknown>;

export type JwtPayload = {
  sub?: string;
  iat?: number;
  nbf?: number;
  exp?: number;
} & Record<string, unknown>;

export type Inspection =
  | { ok: true; header: JwtHeader; payload: JwtPayload; signatureValid: boolean }
  | { ok: false; error: string };

// ───────────── base64url ─────────────

/** Bytes → base64url without padding: the encoding every JWT part uses. */
export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url → bytes. Throws if the text is not valid base64url. */
export function base64UrlToBytes(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('Not base64url');
  let base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  return Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
}

export const encodeJson = (value: unknown): string =>
  bytesToBase64Url(encoder.encode(JSON.stringify(value)));

/** Decode one JWT part into a plain object, or throw. */
export function decodeJsonObject(part: string): Record<string, unknown> {
  const value: unknown = JSON.parse(decoder.decode(base64UrlToBytes(part)));
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Not a JSON object');
  }
  return value as Record<string, unknown>;
}

// ───────────── HMAC-SHA256 ─────────────

function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

/** Build a signed HS256 token from a payload. */
export async function signHs256(payload: JwtPayload, secret: string): Promise<string> {
  const signingInput = `${encodeJson({ alg: 'HS256', typ: 'JWT' })}.${encodeJson(payload)}`;
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(signingInput));
  return `${signingInput}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

/**
 * Decode an HS256 token and check its signature.
 * Uses crypto.subtle.verify, which compares in constant time.
 */
export async function inspectHs256(token: string, secret: string): Promise<Inspection> {
  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    return { ok: false, error: `A signed JWT has 3 parts; this has ${parts.length}.` };
  }
  const [headerPart, payloadPart, signaturePart] = parts as [string, string, string];

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  let signature: Uint8Array<ArrayBuffer>;
  try {
    header = decodeJsonObject(headerPart);
    payload = decodeJsonObject(payloadPart);
    signature = base64UrlToBytes(signaturePart);
  } catch {
    return { ok: false, error: 'The token is not valid base64url JSON.' };
  }
  if (typeof header.alg !== 'string') {
    return { ok: false, error: 'The header has no "alg".' };
  }

  const key = await importHmacKey(secret);
  const signatureValid = await crypto.subtle.verify(
    'HMAC',
    key,
    signature,
    encoder.encode(`${headerPart}.${payloadPart}`),
  );
  return { ok: true, header: header as JwtHeader, payload: payload as JwtPayload, signatureValid };
}

export const nowSeconds = (): number => Math.floor(Date.now() / 1000);
