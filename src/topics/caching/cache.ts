/**
 * A tiny model of a browser cache for one URL, for the caching simulator.
 * Times are in seconds.
 */

export type PolicyId = 'no-store' | 'no-cache' | 'max-age' | 'swr' | 'immutable';

export interface Policy {
  /** The Cache-Control header value. */
  header: string;
  store: boolean;
  /** Seconds the copy is fresh. */
  maxAge: number;
  /** Extra seconds a stale copy may be served while refreshing in the background. */
  staleWhileRevalidate: number;
}

export const POLICIES: Record<PolicyId, Policy> = {
  'no-store': { header: 'no-store', store: false, maxAge: 0, staleWhileRevalidate: 0 },
  'no-cache': { header: 'no-cache', store: true, maxAge: 0, staleWhileRevalidate: 0 },
  'max-age': { header: 'max-age=60', store: true, maxAge: 60, staleWhileRevalidate: 0 },
  swr: { header: 'max-age=60, stale-while-revalidate=30', store: true, maxAge: 60, staleWhileRevalidate: 30 },
  immutable: { header: 'max-age=31536000, immutable', store: true, maxAge: 31_536_000, staleWhileRevalidate: 0 },
};

export interface CachedCopy {
  storedAt: number;
  version: number;
}

export type Outcome = 'fresh' | 'stale-served' | 'not-modified' | 'downloaded';

export interface Result {
  outcome: Outcome;
  /** Version the page shows. */
  version: number;
  /** Rough time the user waits, in milliseconds. */
  waitMs: number;
  cache: CachedCopy | null;
}

export const WAIT_MS: Record<Outcome, number> = {
  fresh: 0,
  'stale-served': 0,
  'not-modified': 80,
  downloaded: 400,
};

/** What happens when the page asks for the URL at time `now`. */
export function load(policy: Policy, cache: CachedCopy | null, now: number, serverVersion: number): Result {
  const download = (): Result => ({
    outcome: 'downloaded',
    version: serverVersion,
    waitMs: WAIT_MS.downloaded,
    cache: policy.store ? { storedAt: now, version: serverVersion } : null,
  });

  if (!policy.store || !cache) return download();

  const age = now - cache.storedAt;
  if (age < policy.maxAge) {
    return { outcome: 'fresh', version: cache.version, waitMs: WAIT_MS.fresh, cache };
  }
  if (age < policy.maxAge + policy.staleWhileRevalidate) {
    // Serve the old copy now; refresh it in the background for next time.
    return {
      outcome: 'stale-served',
      version: cache.version,
      waitMs: WAIT_MS['stale-served'],
      cache: { storedAt: now, version: serverVersion },
    };
  }
  // Stale: ask the server "has it changed?" (If-None-Match with the ETag).
  if (cache.version === serverVersion) {
    return { outcome: 'not-modified', version: cache.version, waitMs: WAIT_MS['not-modified'], cache: { storedAt: now, version: cache.version } };
  }
  return download();
}
