/**
 * Pick a Cache-Control policy, then load the page, let time pass and deploy new versions.
 * A timeline shows the copy's fresh, stale-while-revalidate and stale zones.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';
import { load, POLICIES, type CachedCopy, type Outcome, type PolicyId } from './cache';

const OPTIONS: readonly SegmentOption<PolicyId>[] = [
  { value: 'no-store', label: 'no-store' },
  { value: 'no-cache', label: 'no-cache' },
  { value: 'max-age', label: 'max-age' },
  { value: 'swr', label: '+ SWR' },
  { value: 'immutable', label: 'immutable' },
];

const OUTCOME_LOOK: Record<Outcome, { label: string; colour: string; network: string }> = {
  fresh: { label: 'From cache', colour: 'green', network: 'No network at all' },
  'stale-served': { label: 'Stale, refreshed behind the scenes', colour: 'yellow', network: 'Instant; update fetched in the background' },
  'not-modified': { label: '304 Not Modified', colour: 'sky', network: 'Tiny request: “still the same?” “yes”' },
  downloaded: { label: '200 Downloaded', colour: 'orange', network: 'Full download' },
};

/** The timeline shows this many seconds after the copy was stored. */
const TIMELINE_SECONDS = 120;
const WAIT_STEP = 30;

interface LogEntry {
  id: number;
  at: number;
  outcome: Outcome;
  version: number;
  latest: number;
}

export function CacheSimulator() {
  const [policyId, setPolicyId] = useState<PolicyId>('max-age');
  const [now, setNow] = useState(0);
  const [serverVersion, setServerVersion] = useState(1);
  const [cache, setCache] = useState<CachedCopy | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const policy = POLICIES[policyId];

  function loadPage() {
    const result = load(policy, cache, now, serverVersion);
    setCache(result.cache);
    setLog((entries) =>
      [{ id: entries.length + 1, at: now, outcome: result.outcome, version: result.version, latest: serverVersion }, ...entries].slice(0, 5),
    );
  }

  function reset(nextPolicy: PolicyId = policyId) {
    setPolicyId(nextPolicy);
    setNow(0);
    setServerVersion(1);
    setCache(null);
    setLog([]);
  }

  const age = cache ? now - cache.storedAt : null;
  const pct = (seconds: number) => `${Math.min(100, (seconds / TIMELINE_SECONDS) * 100)}%`;
  const freshEnd = Math.min(policy.maxAge, TIMELINE_SECONDS);
  const swrEnd = Math.min(policy.maxAge + policy.staleWhileRevalidate, TIMELINE_SECONDS);

  return (
    <div className="card cache-sim">
      <SegmentedControl label="Cache-Control policy" options={OPTIONS} value={policyId} onChange={(p) => reset(p)} />
      <p className="header-line">
        <code>Cache-Control: {policy.header}</code>
      </p>

      <div className="timeline" aria-hidden="true">
        {policy.store ? (
          <>
            <span className="zone c-green" style={{ left: 0, width: pct(freshEnd) }} />
            <span className="zone c-yellow" style={{ left: pct(freshEnd), width: `calc(${pct(swrEnd)} - ${pct(freshEnd)})` }} />
            <span className="zone c-red" style={{ left: pct(swrEnd), right: 0 }} />
          </>
        ) : (
          <span className="zone c-gray" style={{ left: 0, right: 0 }} />
        )}
        {age !== null && <span className="now-marker" style={{ left: pct(age) }} />}
      </div>
      <div className="timeline-legend">
        <span className="c-green">Fresh: use the copy</span>
        {policy.staleWhileRevalidate > 0 && <span className="c-yellow">Use it, refresh behind</span>}
        <span className="c-red">Stale: ask the server</span>
      </div>
      <p className="muted small-print" aria-live="polite">
        {age === null ? 'Nothing cached yet.' : `Your copy is ${age} s old (v${cache?.version ?? '?'}). Server has v${serverVersion}.`}
      </p>

      <div className="row">
        <button type="button" className="prominent" onClick={loadPage}>
          Load the Page
        </button>
        <button type="button" onClick={() => setNow((t) => t + WAIT_STEP)}>
          Wait {WAIT_STEP} s
        </button>
        <button type="button" onClick={() => setServerVersion((v) => v + 1)}>
          Deploy v{serverVersion + 1}
        </button>
        <button type="button" className="ghost" onClick={() => reset()}>
          Reset
        </button>
      </div>

      <ul className="event-log" aria-live="polite">
        {log.length === 0 && <li className="hint">Load the page, wait, deploy a new version, and load again.</li>}
        {log.map((entry) => {
          const look = OUTCOME_LOOK[entry.outcome];
          const outdated = entry.version < entry.latest;
          return (
            <li key={entry.id} className={`c-${look.colour}`}>
              <b>{look.label}</b> · {look.network}
              {outdated && <span className="warn-inline"> · showing old v{entry.version}!</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
