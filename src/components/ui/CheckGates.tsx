/**
 * Checkpoints in a row, like airport security: pick a scenario and watch the item
 * pass through each gate until one stops it. Used for token, assertion and certificate checks.
 */
import { useEffect, useState } from 'react';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';

export interface Gate {
  name: string;
  /** The question this gate asks, such as "exp still in the future?". */
  asks: string;
}

export interface GateScenario {
  label: string;
  /** What's notable about the item being checked. */
  item: string;
  /** Index of the gate that stops it, or null if it passes every gate. */
  failsAt: number | null;
  reason: string;
}

interface CheckGatesProps<S extends string> {
  /** Accessible name for the scenario picker. */
  label: string;
  /** Shown before the item description, such as "Token". */
  itemLabel: string;
  gates: readonly Gate[];
  scenarios: Readonly<Record<S, GateScenario>>;
  initial: S;
}

const STEP_MS = 420;
const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One walk through the gates. Re-mounted (via key) for each run, so it starts fresh. */
function GateRun({ gates, scenario }: { gates: readonly Gate[]; scenario: GateScenario }) {
  const lastGate = scenario.failsAt ?? gates.length - 1;
  /** How many gates the item has reached so far. */
  const [reached, setReached] = useState(() => (prefersReducedMotion() ? lastGate + 1 : 0));

  useEffect(() => {
    if (reached > lastGate) return undefined;
    const timer = setTimeout(() => setReached((n) => n + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [reached, lastGate]);

  const finished = reached > lastGate;
  const stoppedAt = scenario.failsAt === null ? null : gates[scenario.failsAt];

  return (
    <>
      <ol className="gate-list">
        {gates.map((gate, i) => {
          const state = i >= reached ? 'waiting' : i === scenario.failsAt ? 'fail' : 'pass';
          const blocked = scenario.failsAt !== null && i > scenario.failsAt;
          return (
            <li key={gate.name} className={`gate ${state}${blocked ? ' blocked' : ''}`}>
              <span className="gate-mark" aria-hidden="true">
                {state === 'pass' ? '✓' : state === 'fail' ? '✕' : i + 1}
              </span>
              <span>
                <b>{gate.name}</b>
                <small>{gate.asks}</small>
              </span>
              <span className="sr-only">
                {state === 'pass' ? 'passed' : state === 'fail' ? 'failed' : blocked ? 'never reached' : 'waiting'}
              </span>
            </li>
          );
        })}
      </ol>
      <p className={`outcome ${!finished ? 'c-gray' : stoppedAt ? 'c-red' : 'c-green'}`} aria-live="polite">
        {!finished ? 'Checking…' : stoppedAt ? `Stopped at ${stoppedAt.name}: ${scenario.reason}` : scenario.reason}
      </p>
    </>
  );
}

export function CheckGates<S extends string>({ label, itemLabel, gates, scenarios, initial }: CheckGatesProps<S>) {
  const [selected, setSelected] = useState<S>(initial);
  const [run, setRun] = useState(0);
  const scenario = scenarios[selected];
  const options: SegmentOption<S>[] = (Object.keys(scenarios) as S[]).map((key) => ({
    value: key,
    label: scenarios[key].label,
  }));

  return (
    <div className="card gates">
      <SegmentedControl label={label} options={options} value={selected} onChange={setSelected} />
      <p className="gate-token">
        <span className="gate-token-label">{itemLabel}</span> {scenario.item}
      </p>
      <GateRun key={`${selected}-${run}`} gates={gates} scenario={scenario} />
      <div className="row">
        <button type="button" className="small" onClick={() => setRun((r) => r + 1)}>
          Run Again
        </button>
      </div>
    </div>
  );
}
