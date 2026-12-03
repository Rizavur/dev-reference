/**
 * A tiny model of TanStack Query's cache for one query key, for the simulator.
 * Times are in seconds.
 */

export interface CacheEntry {
  /** Version of the server data held in the cache. */
  version: number;
  updatedAt: number;
}

export interface QueryState {
  now: number;
  /** Seconds data counts as fresh. Infinity = never stale. */
  staleTime: number;
  entry: CacheEntry | null;
  /** The version the server currently has. */
  serverVersion: number;
  /** What the screen shows. */
  shownVersion: number | null;
}

export type Outcome =
  | 'loading' // nothing cached: spinner, then data
  | 'fresh' // cached and fresh: no request
  | 'background' // cached but stale: shown instantly, refetched behind
  | 'optimistic' // mutation shown before the server confirms
  | 'saved-stale' // mutation saved, screen still old (no invalidation)
  | 'saved-refetched' // mutation saved, query invalidated and refetched
  | 'nothing'; // event with no effect

export interface Step {
  state: QueryState;
  outcome: Outcome;
  requests: number;
}

export const initialState = (staleTime: number): QueryState => ({
  now: 0,
  staleTime,
  entry: null,
  serverVersion: 1,
  shownVersion: null,
});

const isFresh = (s: QueryState): boolean => s.entry !== null && s.now - s.entry.updatedAt < s.staleTime;

const refetched = (s: QueryState): QueryState => ({
  ...s,
  entry: { version: s.serverVersion, updatedAt: s.now },
  shownVersion: s.serverVersion,
});

/** A component using the query mounts (opens the page). */
export function mount(s: QueryState): Step {
  if (!s.entry) return { state: refetched(s), outcome: 'loading', requests: 1 };
  if (isFresh(s)) return { state: { ...s, shownVersion: s.entry.version }, outcome: 'fresh', requests: 0 };
  return { state: refetched(s), outcome: 'background', requests: 1 };
}

/** The user returns to the browser tab (refetchOnWindowFocus). */
export function focus(s: QueryState): Step {
  if (!s.entry || isFresh(s)) return { state: s, outcome: 'nothing', requests: 0 };
  return { state: refetched(s), outcome: 'background', requests: 1 };
}

export const wait = (s: QueryState, seconds: number): QueryState => ({ ...s, now: s.now + seconds });

/** A mutation changes the data on the server. */
export function mutate(s: QueryState, opts: { invalidate: boolean; optimistic: boolean }): Step {
  const saved: QueryState = { ...s, serverVersion: s.serverVersion + 1 };
  if (opts.invalidate) {
    return {
      state: refetched(saved),
      outcome: opts.optimistic ? 'optimistic' : 'saved-refetched',
      requests: 2, // the mutation, then the refetch
    };
  }
  if (opts.optimistic) {
    return { state: { ...saved, shownVersion: saved.serverVersion }, outcome: 'optimistic', requests: 1 };
  }
  return { state: saved, outcome: 'saved-stale', requests: 1 };
}
