import { describe, expect, it } from 'vitest';
import { ATTACKS, header, outcome, type Flags } from './flags';

const best: Flags = { httpOnly: true, secure: true, sameSite: 'Lax', maxAge: true };
const none: Flags = { httpOnly: false, secure: false, sameSite: 'None', maxAge: false };

describe('outcome', () => {
  it('handles every attack well with the recommended flags', () => {
    expect(ATTACKS.every((a) => outcome(a.id, best).good)).toBe(true);
  });

  it('fails every attack with no flags (only the harmless link still works)', () => {
    const good = ATTACKS.filter((a) => outcome(a.id, none).good).map((a) => a.id);
    expect(good).toEqual(['link']);
  });

  it('shows the cost of Strict on links from other sites', () => {
    expect(outcome('link', { ...best, sameSite: 'Strict' }).good).toBe(false);
    expect(outcome('csrf', { ...best, sameSite: 'Strict' }).good).toBe(true);
  });
});

describe('header', () => {
  it('writes the attributes in order', () => {
    expect(header(best)).toBe('sid=abc123; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax');
  });
  it('omits flags that are off', () => {
    expect(header(none)).toBe('sid=abc123; Path=/; SameSite=None');
  });
});
