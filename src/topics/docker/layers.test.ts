import { describe, expect, it } from 'vitest';
import { NAIVE, ORDERED, buildSeconds, rebuilt } from './layers';

describe('docker layer cache', () => {
  it('reinstalls dependencies on every code change when everything is copied first', () => {
    expect(rebuilt(NAIVE, 'code')).toEqual([false, false, true, true, true]);
  });

  it('reuses installed dependencies when the lockfile is copied first', () => {
    expect(rebuilt(ORDERED, 'code')).toEqual([false, false, false, false, true, true]);
    expect(buildSeconds(ORDERED, 'code')).toBeLessThan(buildSeconds(NAIVE, 'code'));
  });

  it('rebuilds everything when the base image changes', () => {
    expect(rebuilt(ORDERED, 'base').every(Boolean)).toBe(true);
  });
});
