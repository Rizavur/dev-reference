import { describe, expect, it } from 'vitest';
import {
  base64UrlToBytes,
  bytesToBase64Url,
  decodeJsonObject,
  encodeJson,
  inspectHs256,
  signHs256,
} from './jwt';

// Made with Node's crypto module, independently of the code under test.
const KNOWN_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9' +
  '.eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkFuYSBMaW0iLCJyb2xlIjoicmVhZGVyIiwiaWF0IjoxNzY0NzIwMDAwLCJleHAiOjE3NjQ3MjA5MDB9' +
  '.4AgrHOrNkYy1gT7rqiu-Nf1SJ5-EiN3GMWRiLpNXHcY';
const KNOWN_SECRET = 'correct-horse-battery-staple';

describe('base64url', () => {
  it('round-trips bytes, including ones that need - and _', () => {
    const bytes = new Uint8Array([251, 255, 191, 0, 1, 2]);
    const text = bytesToBase64Url(bytes);
    expect(text).not.toMatch(/[+/=]/);
    expect(base64UrlToBytes(text)).toEqual(bytes);
  });

  it('rejects characters outside the base64url alphabet', () => {
    expect(() => base64UrlToBytes('abc+')).toThrow();
  });

  it('round-trips JSON objects', () => {
    expect(decodeJsonObject(encodeJson({ a: 1, b: 'ü' }))).toEqual({ a: 1, b: 'ü' });
  });

  it('refuses JSON that is not an object', () => {
    expect(() => decodeJsonObject(encodeJson([1, 2]))).toThrow();
  });
});

describe('HS256', () => {
  it('verifies a token made by another implementation', async () => {
    const result = await inspectHs256(KNOWN_TOKEN, KNOWN_SECRET);
    expect(result).toMatchObject({ ok: true, signatureValid: true });
  });

  it('produces the same token as another implementation', async () => {
    const payload = { sub: 'user_42', name: 'Ana Lim', role: 'reader', iat: 1764720000, exp: 1764720900 };
    expect(await signHs256(payload, KNOWN_SECRET)).toBe(KNOWN_TOKEN);
  });

  it('rejects the wrong secret', async () => {
    const result = await inspectHs256(KNOWN_TOKEN, 'guess123');
    expect(result).toMatchObject({ ok: true, signatureValid: false });
  });

  it('rejects a payload changed after signing', async () => {
    const [header, , signature] = KNOWN_TOKEN.split('.');
    const forged = `${header}.${encodeJson({ sub: 'user_42', role: 'admin' })}.${signature}`;
    const result = await inspectHs256(forged, KNOWN_SECRET);
    expect(result).toMatchObject({ ok: true, signatureValid: false });
  });

  it('explains malformed tokens', async () => {
    expect(await inspectHs256('a.b', KNOWN_SECRET)).toMatchObject({ ok: false });
    expect(await inspectHs256('!!.??.**', KNOWN_SECRET)).toMatchObject({ ok: false });
  });
});
