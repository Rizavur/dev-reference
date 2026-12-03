/**
 * Play with one TanStack Query: open the page, switch tabs, wait, and save changes,
 * under different staleTime settings and mutation strategies.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';
import { focus, initialState, mount, mutate, wait, type Outcome, type QueryState, type Step } from './queryModel';

type Stale = '0' | '30' | 'inf';
const STALE: Record<Stale, number> = { '0': 0, '30': 30, inf: Number.POSITIVE_INFINITY };
const STALE_OPTIONS: readonly SegmentOption<Stale>[] = [
  { value: '0', label: 'staleTime: 0' },
  { value: '30', label: '30 s' },
  { value: 'inf', label: 'Infinity' },
];

type Strategy = 'none' | 'invalidate' | 'optimistic';
const STRATEGY_OPTIONS: readonly SegmentOption<Strategy>[] = [
  { value: 'none', label: 'Just Save' },
  { value: 'invalidate', label: '+ Invalidate' },
  { value: 'optimistic', label: '+ Optimistic' },
];

const LOOK: Record<Outcome, { colour: string; text: string }> = {
  loading: { colour: 'orange', text: 'Spinner, then data. Nothing was cached yet.' },
  fresh: { colour: 'green', text: 'Shown instantly from cache. Still fresh, so no request.' },
  background: { colour: 'sky', text: 'Shown instantly from cache, refetched in the background because it was stale.' },
  optimistic: { colour: 'purple', text: 'Screen updated before the server replied; confirmed by a refetch.' },
  'saved-stale': { colour: 'red', text: 'Saved on the server, but the list still shows old data.' },
  'saved-refetched': { colour: 'green', text: 'Saved, then the list refetched and updated.' },
  nothing: { colour: 'gray', text: 'Nothing happened: data is still fresh.' },
};

interface LogEntry {
  id: number;
  action: string;
  step: Step;
}

export function QuerySimulator() {
  const [stale, setStale] = useState<Stale>('30');
  const [strategy, setStrategy] = useState<Strategy>('invalidate');
  const [state, setState] = useState<QueryState>(() => initialState(STALE[stale]));
  const [log, setLog] = useState<LogEntry[]>([]);
  const [requests, setRequests] = useState(0);

  function record(action: string, step: Step) {
    setState(step.state);
    setRequests((r) => r + step.requests);
    setLog((l) => [{ id: l.length + 1, action, step }, ...l].slice(0, 5));
  }

  function reset(next: Stale = stale) {
    setStale(next);
    setState(initialState(STALE[next]));
    setLog([]);
    setRequests(0);
  }

  const age = state.entry ? state.now - state.entry.updatedAt : null;
  const fresh = age !== null && age < state.staleTime;
  const outdated = state.shownVersion !== null && state.shownVersion < state.serverVersion;

  return (
    <div className="card query-sim">
      <div className="paint-pickers">
        <span className="field-label">How long data stays fresh</span>
        <SegmentedControl label="staleTime" options={STALE_OPTIONS} value={stale} onChange={(v) => reset(v)} />
        <span className="field-label">After saving a change</span>
        <SegmentedControl label="Mutation strategy" options={STRATEGY_OPTIONS} value={strategy} onChange={setStrategy} />
      </div>

      <div className="tokens-pair">
        <div className="token-tile">
          <span className="tile-kicker">Query Cache · ['todos']</span>
          <b>{state.entry ? `v${state.entry.version}` : 'empty'}</b>
          <small>
            {state.entry ? `${age} s old · ${fresh ? 'fresh' : 'stale'}` : 'Nothing fetched yet'}
          </small>
        </div>
        <div className="token-tile">
          <span className="tile-kicker">Screen Shows</span>
          <b className={outdated ? 'warn-inline' : undefined}>
            {state.shownVersion === null ? '—' : `v${state.shownVersion}`}
          </b>
          <small>
            Server has v{state.serverVersion} · {requests} request{requests === 1 ? '' : 's'} so far
          </small>
        </div>
      </div>

      <div className="row">
        <button type="button" className="prominent" onClick={() => record('Open the page', mount(state))}>
          Open the Page
        </button>
        <button type="button" onClick={() => record('Come back to the tab', focus(state))}>
          Switch Tab and Back
        </button>
        <button type="button" onClick={() => setState((s) => wait(s, 20))}>
          Wait 20 s
        </button>
        <button
          type="button"
          onClick={() =>
            record(
              'Add a todo',
              mutate(state, { invalidate: strategy !== 'none', optimistic: strategy === 'optimistic' }),
            )
          }
        >
          Add a Todo
        </button>
        <button type="button" className="ghost" onClick={() => reset()}>
          Reset
        </button>
      </div>

      <ul className="event-log" aria-live="polite">
        {log.length === 0 && <li className="hint">Open the page, then try the other buttons.</li>}
        {log.map((entry) => (
          <li key={entry.id} className={`c-${LOOK[entry.step.outcome].colour}`}>
            <b>{entry.action}:</b> {LOOK[entry.step.outcome].text}
          </li>
        ))}
      </ul>
    </div>
  );
}
