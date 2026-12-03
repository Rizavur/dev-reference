import { describe, expect, it } from 'vitest';
import { focus, initialState, mount, mutate, wait } from './queryModel';

describe('query cache model', () => {
  it('loads once, then serves fresh data from cache without a request', () => {
    const first = mount(initialState(30));
    expect(first).toMatchObject({ outcome: 'loading', requests: 1 });
    const second = mount(wait(first.state, 10));
    expect(second).toMatchObject({ outcome: 'fresh', requests: 0 });
  });

  it('shows stale data instantly and refetches in the background', () => {
    const first = mount(initialState(0));
    expect(mount(first.state)).toMatchObject({ outcome: 'background', requests: 1 });
  });

  it('refetches on window focus only when stale', () => {
    const loaded = mount(initialState(30)).state;
    expect(focus(wait(loaded, 5)).outcome).toBe('nothing');
    expect(focus(wait(loaded, 40)).outcome).toBe('background');
  });

  it('keeps showing old data after a mutation unless the query is invalidated', () => {
    const loaded = mount(initialState(Infinity)).state;
    const stale = mutate(loaded, { invalidate: false, optimistic: false });
    expect(stale.state.shownVersion).toBe(1);
    expect(stale.state.serverVersion).toBe(2);
    const fixed = mutate(loaded, { invalidate: true, optimistic: false });
    expect(fixed.state.shownVersion).toBe(2);
  });
});
