import { describe, expect, it } from 'vitest';
import { load, POLICIES } from './cache';

describe('cache model', () => {
  it('never stores with no-store', () => {
    const first = load(POLICIES['no-store'], null, 0, 1);
    expect(first).toMatchObject({ outcome: 'downloaded', cache: null });
  });

  it('revalidates every time with no-cache', () => {
    const first = load(POLICIES['no-cache'], null, 0, 1);
    expect(load(POLICIES['no-cache'], first.cache, 1, 1).outcome).toBe('not-modified');
    expect(load(POLICIES['no-cache'], first.cache, 1, 2)).toMatchObject({ outcome: 'downloaded', version: 2 });
  });

  it('serves from cache while fresh, even if the server changed', () => {
    const first = load(POLICIES['max-age'], null, 0, 1);
    expect(load(POLICIES['max-age'], first.cache, 30, 2)).toMatchObject({ outcome: 'fresh', version: 1 });
    expect(load(POLICIES['max-age'], first.cache, 61, 2)).toMatchObject({ outcome: 'downloaded', version: 2 });
  });

  it('serves stale instantly inside the stale-while-revalidate window, then has the new copy', () => {
    const first = load(POLICIES.swr, null, 0, 1);
    const stale = load(POLICIES.swr, first.cache, 70, 2);
    expect(stale).toMatchObject({ outcome: 'stale-served', version: 1, waitMs: 0 });
    expect(load(POLICIES.swr, stale.cache, 71, 2)).toMatchObject({ outcome: 'fresh', version: 2 });
  });
});
