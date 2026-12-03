import { describe, expect, it } from 'vitest';
import { averageSeconds, humanDuration } from './crack';

describe('crack estimates', () => {
  it('is far slower to crack with a slow hash', () => {
    expect(averageSeconds(8, 'alnum', 'argon2id')).toBeGreaterThan(averageSeconds(8, 'alnum', 'md5') * 1e7);
  });

  it('grows with length', () => {
    expect(averageSeconds(10, 'lower', 'sha256')).toBeCloseTo(averageSeconds(9, 'lower', 'sha256') * 26);
  });
});

describe('humanDuration', () => {
  it.each([
    [0.2, 'instantly'],
    [1, '1 second'],
    [7200, '2 hours'],
    [3 * 86400, '3 days'],
    [5e3 * 365.25 * 86400, 'about 5 thousand years'],
    [1e20, 'longer than the age of the universe'],
  ])('%s seconds → %s', (seconds, text) => {
    expect(humanDuration(seconds)).toBe(text);
  });
});
