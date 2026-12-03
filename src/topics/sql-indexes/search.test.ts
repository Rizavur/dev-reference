import { describe, expect, it } from 'vitest';
import { indexProbes, scanProbes, usablePrefix } from './search';

const SORTED = Array.from({ length: 32 }, (_, i) => `name${String(i).padStart(2, '0')}`);

describe('scan vs index', () => {
  it('scans every row up to the match', () => {
    expect(scanProbes(4)).toEqual([0, 1, 2, 3, 4]);
  });

  it('finds any of 32 rows in at most 6 looks', () => {
    for (const target of SORTED) {
      const probes = indexProbes(SORTED, target);
      expect(probes.length).toBeLessThanOrEqual(6);
      expect(SORTED[probes[probes.length - 1] ?? -1]).toBe(target);
    }
  });
});

describe('composite index prefix', () => {
  const index = ['last_name', 'first_name', 'city'];

  it('uses leading columns', () => {
    expect(usablePrefix(index, ['last_name', 'first_name'])).toEqual(['last_name', 'first_name']);
  });

  it('stops at the first gap', () => {
    expect(usablePrefix(index, ['last_name', 'city'])).toEqual(['last_name']);
  });

  it('cannot start in the middle', () => {
    expect(usablePrefix(index, ['first_name', 'city'])).toEqual([]);
  });
});
